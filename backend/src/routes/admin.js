import express from 'express';
import { getDashboardStats, getUsageAnalytics, getSystemHealth, getUsers, updateUser } from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/analytics', getUsageAnalytics);
router.get('/health', getSystemHealth);
router.get('/users', getUsers);
router.put('/users/:userId', updateUser);

export default router;
