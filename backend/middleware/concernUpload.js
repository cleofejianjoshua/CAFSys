const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const multer = require('multer');

const uploadDirectory = process.env.VERCEL
  ? path.join(os.tmpdir(), 'cafsys', 'uploads', 'concerns')
  : path.join(__dirname, '..', 'uploads', 'concerns');
fs.mkdirSync(uploadDirectory, { recursive: true });

const ALLOWED_TYPES = new Map([
  ['image/jpeg', new Set(['.jpg', '.jpeg'])],
  ['image/jpg', new Set(['.jpg', '.jpeg'])],
  ['image/png', new Set(['.png'])],
  ['image/gif', new Set(['.gif'])],
  ['image/webp', new Set(['.webp'])],
  ['application/pdf', new Set(['.pdf'])],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDirectory),
    filename: (_request, file, callback) => callback(
      null,
      `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`,
    ),
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 5,
    fields: 3,
    parts: 8,
  },
  fileFilter: (_request, file, callback) => {
    const extensions = ALLOWED_TYPES.get(file.mimetype);
    const extension = path.extname(file.originalname).toLowerCase();
    if (!extensions || !extensions.has(extension)) {
      return callback(new Error('Attachments must be JPEG, PNG, GIF, WebP, or PDF files'));
    }
    return callback(null, true);
  },
});

function uploadConcernAttachments(request, response, next) {
  upload.array('attachments', 5)(request, response, (error) => {
    if (!error) return next();

    const status = error instanceof multer.MulterError
      ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
      : 400;
    return response.status(status).json({ error: error.message || 'Invalid attachment upload' });
  });
}

module.exports = { uploadConcernAttachments, uploadDirectory };
