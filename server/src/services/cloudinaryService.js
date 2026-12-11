import crypto from 'crypto';
import env from '../config/env.js';

export function isCloudinaryConfigured() {
  if (env.nodeEnv === 'test') return false;
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

/**
 * Upload a PDF Buffer to Cloudinary as a raw file using signed REST API.
 */
export async function uploadPdfToCloudinary(pdfBuffer, publicId) {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'solar-quotations';
  const cleanPublicId = String(publicId || `quotation-${timestamp}`).replace(
    /[^A-Za-z0-9_-]/g,
    '_'
  );

  // Cloudinary signature: sorted params joined by '&' + apiSecret, SHA-1 hex
  const paramString = `folder=${folder}&public_id=${cleanPublicId}&timestamp=${timestamp}${env.cloudinary.apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramString).digest('hex');

  const form = new FormData();
  form.append(
    'file',
    new Blob([pdfBuffer], { type: 'application/pdf' }),
    `${cleanPublicId}.pdf`
  );
  form.append('api_key', env.cloudinary.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', cleanPublicId);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/raw/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: form });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary PDF upload failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
  };
}
