import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const ALLOWED_MIME_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function createImageUpload(subFolder = 'general') {
  const targetDir = path.join(env.uploadDir, subFolder);
  ensureDir(targetDir);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      ensureDir(targetDir);
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      const ext = ALLOWED_MIME_EXT[file.mimetype] || '.png';
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });

  return multer({
    storage,
    limits: { fileSize: env.maxFileSizeBytes },
    fileFilter: (req, file, cb) => {
      if (!ALLOWED_MIME_EXT[file.mimetype]) {
        return cb(
          new AppError('Unsupported file type. Allowed formats: PNG, JPG, WEBP, SVG.', 400)
        );
      }
      return cb(null, true);
    },
  });
}
