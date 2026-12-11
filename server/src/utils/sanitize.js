const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape HTML special characters before interpolating user data into PDF templates.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Trim string inputs and recursively sanitize plain objects against MongoDB operator keys.
 */
export function sanitizeInput(value) {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeInput(item));
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      // Strip Mongo operator keys or dotted paths from untrusted payloads.
      if (key.startsWith('$') || key.includes('.')) continue;
      clean[key] = sanitizeInput(val);
    }
    return clean;
  }
  return value;
}
