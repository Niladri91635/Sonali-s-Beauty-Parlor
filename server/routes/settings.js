const express = require('express');
const router = express.Router();
const db = require('../database');
const authMiddleware = require('../middleware/auth');

// GET /api/settings - Public
router.get('/', async (req, res) => {
    try {
        const rows = await db.allAsync('SELECT key, value FROM site_settings');
        const settings = {};
        rows.forEach(r => settings[r.key] = r.value);
        res.json({ success: true, data: settings });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// PUT /api/settings - Admin
router.put('/', authMiddleware, async (req, res) => {
    try {
        const updates = req.body;
        const promises = Object.entries(updates).map(([key, value]) =>
            db.runAsync(
                'INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
                [key, value]
            )
        );
        await Promise.all(promises);
        res.json({ success: true, message: 'Settings updated successfully!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// GET /api/settings/stats - Admin dashboard stats
router.get('/stats', authMiddleware, async (req, res) => {
    try {
        const [gc, sc, mc, um, tc, pt] = await Promise.all([
            db.getAsync('SELECT COUNT(*) as count FROM gallery'),
            db.getAsync('SELECT COUNT(*) as count FROM services WHERE is_active = 1'),
            db.getAsync('SELECT COUNT(*) as count FROM contact_messages'),
            db.getAsync('SELECT COUNT(*) as count FROM contact_messages WHERE is_read = 0'),
            db.getAsync('SELECT COUNT(*) as count FROM testimonials'),
            db.getAsync('SELECT COUNT(*) as count FROM testimonials WHERE is_approved = 0'),
        ]);

        res.json({
            success: true,
            data: {
                galleryCount: gc.count, servicesCount: sc.count,
                messagesCount: mc.count, unreadMessages: um.count,
                testimonialsCount: tc.count, pendingTestimonials: pt.count
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
