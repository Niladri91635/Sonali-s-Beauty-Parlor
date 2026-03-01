const express = require('express');
const router = express.Router();
const db = require('../database');
const authMiddleware = require('../middleware/auth');

// POST /api/contact
router.post('/', async (req, res) => {
    try {
        const { name, phone, email, service, message } = req.body;
        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Name and phone are required' });
        }

        await db.runAsync(
            'INSERT INTO contact_messages (name, phone, email, service, message) VALUES (?, ?, ?, ?, ?)',
            [name, phone, email || '', service || '', message || '']
        );

        res.json({ success: true, message: 'Thank you! We will contact you soon. 💖' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// GET /api/contact - Admin
router.get('/', authMiddleware, async (req, res) => {
    try {
        const messages = await db.allAsync('SELECT * FROM contact_messages ORDER BY created_at DESC');
        res.json({ success: true, data: messages });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// PUT /api/contact/:id/read - Admin
router.put('/:id/read', authMiddleware, async (req, res) => {
    try {
        await db.runAsync('UPDATE contact_messages SET is_read = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Marked as read' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// DELETE /api/contact/:id - Admin
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await db.runAsync('DELETE FROM contact_messages WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Message deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
