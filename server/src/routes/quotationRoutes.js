import express from 'express';
import {
  calculateQuotationPreview,
  createQuotation,
  createRevision,
  deleteQuotation,
  duplicateQuotation,
  finalizeQuotation,
  getDashboardStats,
  getQuotationById,
  getRevisionHistory,
  listQuotations,
  renderQuotationPdf,
  updateQuotation,
} from '../controllers/quotationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { quotationInputSchema } from '../validators/schemas.js';

const router = express.Router();

router.use(requireAuth);
router.get('/stats', getDashboardStats);
router.post('/calculate', validateBody(quotationInputSchema), calculateQuotationPreview);
router.get('/', listQuotations);
router.post('/', validateBody(quotationInputSchema), createQuotation);
router.get('/:id', getQuotationById);
router.put('/:id', validateBody(quotationInputSchema), updateQuotation);
router.delete('/:id', deleteQuotation);
router.post('/:id/duplicate', duplicateQuotation);
router.post('/:id/finalize', finalizeQuotation);
router.post('/:id/revise', createRevision);
router.get('/:id/revisions', getRevisionHistory);
router.get('/:id/pdf', renderQuotationPdf);

export default router;
