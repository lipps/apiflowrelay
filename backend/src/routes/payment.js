import express from 'express';
import { createOrder, getOrders, getOrderById, processPayment, webhookHandler } from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/orders', authenticate, createOrder);
router.get('/orders', authenticate, getOrders);
router.get('/orders/:orderId', authenticate, getOrderById);
router.post('/orders/:orderId/pay', authenticate, processPayment);
router.post('/webhook', webhookHandler);

export default router;
