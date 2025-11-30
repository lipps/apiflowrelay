const rateLimits = new Map();

export const rateLimit = (windowMs, max) => {
  return (req, res, next) => {
    const identifier = req.apiKey ? req.apiKey.key : req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    if (!rateLimits.has(identifier)) {
      rateLimits.set(identifier, {
        requests: [],
        tokens: []
      });
    }

    const limit = rateLimits.get(identifier);
    limit.requests = limit.requests.filter(time => time > windowStart);
    limit.tokens = limit.tokens.filter(time => time > windowStart);

    if (limit.requests.length >= max) {
      return res.status(429).json({
        success: false,
        error: {
          message: '请求过于频繁，请稍后再试',
          retry_after: Math.ceil((limit.requests[0] + windowMs - now) / 1000)
        }
      });
    }

    limit.requests.push(now);
    next();
  };
};

export const tokenBucket = (capacity, refillRate) => {
  return (req, res, next) => {
    const identifier = req.apiKey ? req.apiKey.key : req.ip;
    const now = Date.now();
    const windowStart = now - 60000;

    if (!rateLimits.has(identifier)) {
      rateLimits.set(identifier, {
        requests: [],
        tokens: []
      });
    }

    const limit = rateLimits.get(identifier);
    const tokensSinceLastRefill = limit.tokens.filter(time => time > windowStart).length;
    const newTokens = Math.floor((now - windowStart) / 60000 * refillRate);
    const totalTokens = Math.min(capacity, tokensSinceLastRefill + newTokens);

    if (totalTokens <= 0) {
      return res.status(429).json({
        success: false,
        error: {
          message: '令牌不足，请稍后再试'
        }
      });
    }

    limit.tokens.push(now);
    next();
  };
};

export const checkApiKeyLimits = async (req, res, next) => {
  try {
    const apiKey = req.apiKey;

    if (!apiKey) {
      return next();
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    if (apiKey.lastUsedAt) {
      const lastUsed = new Date(apiKey.lastUsedAt);

      if (apiKey.dailyUsage >= apiKey.rateLimit.requestsPerDay && lastUsed >= today) {
        return res.status(429).json({
          success: false,
          error: {
            message: '已达到每日请求限制'
          }
        });
      }
    }

    next();
  } catch (error) {
    next();
  }
};
