import fs from 'fs';
import path from 'path';
import env from '../config/env.js';

const EXT_TO_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

/**
 * Convert local `/uploads/...` paths into embedded data URIs so Puppeteer renders logos reliably.
 */
export function resolveUploadToDataUri(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:image/')) return url;
  if (!url.startsWith('/uploads/')) return '';

  const relativePath = url.replace(/^\/uploads\//, '');
  const resolved = path.resolve(env.uploadDir, relativePath);
  const uploadRoot = path.resolve(env.uploadDir);

  if (!resolved.startsWith(uploadRoot + path.sep)) {
    return '';
  }

  if (!fs.existsSync(resolved)) {
    return '';
  }

  const ext = path.extname(resolved).toLowerCase();
  const mime = EXT_TO_MIME[ext];
  if (!mime) return '';

  const buffer = fs.readFileSync(resolved);
  return `data:${mime};base64,${buffer.toString('base64')}`;
}
