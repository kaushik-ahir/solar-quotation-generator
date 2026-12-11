import express from 'express';
import {
  getSettings,
  updateSettings,
  uploadSettingsMedia,
} from '../controllers/settingsController.js';
import { requireAuth } from '../middleware/auth.js';
import { createImageUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { companySettingsSchema } from '../validators/schemas.js';

const router = express.Router();
const uploadCompanyMedia = createImageUpload('company');

router.use(requireAuth);
router.get('/', getSettings);
router.put('/', validateBody(companySettingsSchema), updateSettings);
router.post('/upload/:type', uploadCompanyMedia.single('file'), uploadSettingsMedia);

export default router;
