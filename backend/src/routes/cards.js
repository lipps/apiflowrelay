import express from 'express';
import { generateCards, useCard, getCardsByBatch, getUserCards, getCardStats, cleanExpiredCards } from '../controllers/cardController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';

const router = express.Router();

router.post('/generate', authenticate, authorize('admin'), generateCards);
router.post('/use', authenticate, useCard);
router.get('/batch/:batchId', authenticate, authorize('admin'), getCardsByBatch);
router.get('/my', authenticate, getUserCards);
router.get('/stats', authenticate, authorize('admin'), getCardStats);
router.post('/cleanup', authenticate, authorize('admin'), cleanExpiredCards);

export default router;
