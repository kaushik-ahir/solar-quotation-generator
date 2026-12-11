import AppError from '../utils/AppError.js';
import { sanitizeInput } from '../utils/sanitize.js';

/**
 * Validate and sanitize req.body against a Zod schema.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const sanitized = sanitizeInput(req.body);
    const parsed = schema.safeParse(sanitized);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(issues[0]?.message || 'Validation failed', 400, issues));
    }
    req.body = parsed.data;
    return next();
  };
}
