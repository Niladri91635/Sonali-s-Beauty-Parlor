const express = require('express');
const router = express.Router();
const db = require('../database');
const authMiddleware = require('../middleware/auth');

// GET /api/services
router.get('/', async (req, res) => {
    try {
        const services = await db.allAsync('SELECT * FROM services WHERE is_active = 1 ORDER BY category, name');
        res.json({ success: true, data: services });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// POST /api/services
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, category, description, price_from, price_to, duration, icon } = req.body;
        if (!name || !category || !description) {
            return res.status(400).json({ success: false, message: 'Name, category and description are required' });
        }

        const result = await db.runAsync(
            'INSERT INTO services (name, category, description, price_from, price_to, duration, icon) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [name, category, description, price_from || '', price_to || '', duration || '', icon || '✨']
        );

        const newService = await db.getAsync('SELECT * FROM services WHERE id = ?', [result.lastID]);
        res.json({ success: true, data: newService, message: 'Service added successfully!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// PUT /api/services/:id
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { name, category, description, price_from, price_to, duration, icon, is_active } = req.body;
        const existing = await db.getAsync('SELECT * FROM services WHERE id = ?', [req.params.id]);
        if (!existing) return res.status(404).json({ success: false, message: 'Service not found' });

        await db.runAsync(
            'UPDATE services SET name=?, category=?, description=?, price_from=?, price_to=?, duration=?, icon=?, is_active=? WHERE id=?',
            [
                name || existing.name, category || existing.category, description || existing.description,
                price_from !== undefined ? price_from : existing.price_from,
                price_to !== undefined ? price_to : existing.price_to,
                duration || existing.duration, icon || existing.icon,
                is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
                req.params.id
            ]
        );

        const updated = await db.getAsync('SELECT * FROM services WHERE id = ?', [req.params.id]);
        res.json({ success: true, data: updated, message: 'Service updated successfully!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// DELETE /api/services/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const existing = await db.getAsync('SELECT * FROM services WHERE id = ?', [req.params.id]);
        if (!existing) return res.status(404).json({ success: false, message: 'Service not found' });
        await db.runAsync('DELETE FROM services WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Service deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
