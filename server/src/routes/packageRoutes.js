import express from 'express';
import {
  createPackage,
  duplicatePackage,
  getPackageById,
  listPackages,
  togglePackageStatus,
  updatePackage,
} from '../controllers/packageController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { packageSchema } from '../validators/schemas.js';

const router = express.Router();

router.use(requireAuth);
router.get('/', listPackages);
router.post('/', validateBody(packageSchema), createPackage);
router.get('/:id', getPackageById);
router.put('/:id', validateBody(packageSchema), updatePackage);
router.patch('/:id/status', togglePackageStatus);
router.post('/:id/duplicate', duplicatePackage);

export default router;
