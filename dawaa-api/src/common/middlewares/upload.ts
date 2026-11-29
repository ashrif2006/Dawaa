import multer from 'multer';
import { AppError } from '../errors/AppError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_FILES_PER_REQUEST = 10;

export const imageUpload = multer({
  storage: multer.memoryStorage(), // الملف في الـ RAM، وبنبعته لـ Cloudinary على طول
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES_PER_REQUEST },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new AppError(400, 'Only JPEG, PNG and WebP images are allowed'));
    }
    cb(null, true);
  },
});