import express from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  toggleProductStatus,
  updateProduct,
  uploadProductMedia,
} from '../controllers/productController.js';
import { requireAuth } from '../middleware/auth.js';
import { createImageUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { productSchema } from '../validators/schemas.js';

const router = express.Router();
const uploadProductImage = createImageUpload('products');

router.use(requireAuth);
router.get('/', listProducts);
router.post('/', validateBody(productSchema), createProduct);
router.get('/:id', getProductById);
router.put('/:id', validateBody(productSchema), updateProduct);
router.patch('/:id/status', toggleProductStatus);
router.delete('/:id', deleteProduct);
router.post('/:id/upload/:type', uploadProductImage.single('file'), uploadProductMedia);

export default router;
