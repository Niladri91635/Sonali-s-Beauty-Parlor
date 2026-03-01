const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, 'gallery-' + uniqueSuffix + ext);
    }
});

// Detect media type from mimetype
function getMediaType(mimetype) {
    if (mimetype.startsWith('video/')) return 'video';
    return 'image';
}

const ALLOWED_IMAGE = /jpeg|jpg|png|gif|webp/;
const ALLOWED_VIDEO = /mp4|webm|mov|avi|mkv|3gp/;

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const mime = file.mimetype;

    const isImage = ALLOWED_IMAGE.test(ext) && mime.startsWith('image/');
    const isVideo = ALLOWED_VIDEO.test(ext) && mime.startsWith('video/');

    if (isImage || isVideo) {
        req.mediaType = getMediaType(mime); // attach to request for later use
        cb(null, true);
    } else {
        cb(new Error('Only images (jpg, png, webp, gif) and videos (mp4, webm, mov) are allowed'));
    }
};

const upload = multer({
    storage,
    limits: {
        fileSize: 100 * 1024 * 1024 // 100MB limit (videos can be large)
    },
    fileFilter
});

module.exports = upload;
