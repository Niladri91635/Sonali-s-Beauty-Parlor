const express = require('express');
const router = express.Router();
const db = require('../database');
const authMiddleware = require('../middleware/auth');

// GET /api/testimonials - Public
router.get('/', async (req, res) => {
    try {
        const testimonials = await db.allAsync(
            'SELECT * FROM testimonials WHERE is_approved = 1 ORDER BY created_at DESC'
        );
        res.json({ success: true, data: testimonials });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// POST /api/testimonials - Public: submit review
router.post('/', async (req, res) => {
    try {
        const { customer_name, rating, review, service_taken } = req.body;
        if (!customer_name || !review) {
            return res.status(400).json({ success: false, message: 'Name and review are required' });
        }

        await db.runAsync(
            'INSERT INTO testimonials (customer_name, rating, review, service_taken, is_approved) VALUES (?, ?, ?, ?, 0)',
            [customer_name, Math.min(Math.max(parseInt(rating) || 5, 1), 5), review, service_taken || '']
        );

        res.json({ success: true, message: 'Thank you for your review! It will appear after approval.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// GET /api/testimonials/all - Admin
router.get('/all', authMiddleware, async (req, res) => {
    try {
        const testimonials = await db.allAsync('SELECT * FROM testimonials ORDER BY created_at DESC');
        res.json({ success: true, data: testimonials });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// PUT /api/testimonials/:id/approve - Admin
router.put('/:id/approve', authMiddleware, async (req, res) => {
    try {
        await db.runAsync('UPDATE testimonials SET is_approved = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Testimonial approved!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// DELETE /api/testimonials/:id - Admin
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await db.runAsync('DELETE FROM testimonials WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Testimonial deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
