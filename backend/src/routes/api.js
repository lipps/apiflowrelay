import express from 'express';
import { chatCompletions, completions, getUsageStats } from '../controllers/proxyController.js';
import { authenticateApiKey } from '../middleware/auth.js';
import { checkApiKeyPermission } from '../middleware/authorize.js';
import { tokenBucket, checkApiKeyLimits } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/chat/completions',
  authenticateApiKey,
  checkApiKeyPermission('chat'),
  checkApiKeyLimits,
  tokenBucket(60, 60),
  chatCompletions
);

router.post('/completions',
  authenticateApiKey,
  checkApiKeyPermission('completion'),
  checkApiKeyLimits,
  tokenBucket(60, 60),
  completions
);

router.get('/usage',
  authenticateApiKey,
  getUsageStats
);

export default router;
