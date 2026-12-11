import express from 'express';
import {
  changePassword,
  createUser,
  getCurrentUser,
  listUsers,
  login,
  logout,
} from '../controllers/authController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  createUserSchema,
  loginSchema,
} from '../validators/schemas.js';

const router = express.Router();

router.post('/login', validateBody(loginSchema), login);
router.post('/logout', logout);

router.get('/me', requireAuth, getCurrentUser);
router.put('/change-password', requireAuth, validateBody(changePasswordSchema), changePassword);
router.get('/users', requireAuth, requireAdmin, listUsers);
router.post('/users', requireAuth, requireAdmin, validateBody(createUserSchema), createUser);

export default router;
