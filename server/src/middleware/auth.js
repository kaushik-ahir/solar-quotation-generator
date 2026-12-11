import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export const AUTH_COOKIE_NAME = 'solar_quote_token';

/**
 * Verify JWT stored in HTTP-only cookie and attach active user to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError('Your session has expired. Please log in again.', 401);
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw new AppError('Account is inactive or unavailable.', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Administrator permission is required for this action.', 403));
  }
  return next();
}
