const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const db = require('../database');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

// Add media_type column if missing (safe migration)
db.run(`ALTER TABLE gallery ADD COLUMN media_type TEXT DEFAULT 'image'`, () => {
    // Ignore error if column already exists
});

// GET /api/gallery
router.get('/', async (req, res) => {
    try {
        const { category } = req.query;
        let images;
        if (category && category !== 'all') {
            images = await db.allAsync(
                'SELECT * FROM gallery WHERE category = ? ORDER BY is_featured DESC, created_at DESC',
                [category]
            );
        } else {
            images = await db.allAsync(
                'SELECT * FROM gallery ORDER BY is_featured DESC, created_at DESC'
            );
        }
        res.json({ success: true, data: images });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// GET /api/gallery/categories
router.get('/categories', async (req, res) => {
    try {
        const rows = await db.allAsync('SELECT DISTINCT category FROM gallery ORDER BY category');
        res.json({ success: true, data: rows.map(r => r.category) });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// POST /api/gallery — Upload image or video
router.post('/', authMiddleware, upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Media file required' });
        }

        const { title, category, description, is_featured } = req.body;
        if (!title || !category) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ success: false, message: 'Title and category are required' });
        }

        // Detect media type from mimetype
        const media_type = req.file.mimetype.startsWith('video/') ? 'video' : 'image';
        const media_url = '/uploads/' + req.file.filename;

        const result = await db.runAsync(
            'INSERT INTO gallery (title, category, image_url, description, is_featured, media_type) VALUES (?, ?, ?, ?, ?, ?)',
            [title, category, media_url, description || '', is_featured === 'true' ? 1 : 0, media_type]
        );

        const newItem = await db.getAsync('SELECT * FROM gallery WHERE id = ?', [result.lastID]);
        res.json({ success: true, data: newItem, message: `${media_type === 'video' ? '🎥 Video' : '📸 Image'} uploaded successfully!` });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ success: false, message: 'Server error: ' + error.message });
    }
});

// PUT /api/gallery/:id
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { title, category, description, is_featured } = req.body;
        const existing = await db.getAsync('SELECT * FROM gallery WHERE id = ?', [req.params.id]);
        if (!existing) return res.status(404).json({ success: false, message: 'Item not found' });

        await db.runAsync(
            'UPDATE gallery SET title=?, category=?, description=?, is_featured=? WHERE id=?',
            [
                title || existing.title,
                category || existing.category,
                description !== undefined ? description : existing.description,
                is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
                req.params.id
            ]
        );

        const updated = await db.getAsync('SELECT * FROM gallery WHERE id = ?', [req.params.id]);
        res.json({ success: true, data: updated, message: 'Updated successfully!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// DELETE /api/gallery/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const item = await db.getAsync('SELECT * FROM gallery WHERE id = ?', [req.params.id]);
        if (!item) return res.status(404).json({ success: false, message: 'Item not found' });

        const filePath = path.join(__dirname, '../../', item.image_url);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        await db.runAsync('DELETE FROM gallery WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
