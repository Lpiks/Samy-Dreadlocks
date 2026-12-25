const router = require('express').Router();
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const verifyAdmin = require('../middleware/verifyAdmin');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            return cb(new Error('Only JPEG, PNG, WebP, or GIF images are allowed.'));
        }
        cb(null, true);
    }
});

router.post('/', verifyAdmin, (req, res) => {
    upload.single('image')(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ message: err.message || 'Invalid file upload' });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        try {
            const b64 = Buffer.from(req.file.buffer).toString('base64');
            const dataURI = `data:${req.file.mimetype};base64,${b64}`;

            const result = await cloudinary.uploader.upload(dataURI, {
                folder: 'samy-locks',
                resource_type: 'image'
            });

            res.json({ url: result.secure_url });
        } catch (error) {
            console.error('Upload Error:', error);
            res.status(500).json({ message: 'Image upload failed' });
        }
    });
});

module.exports = router;
