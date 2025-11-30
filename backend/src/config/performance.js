export const performanceConfig = {
  database: {
    poolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  },
  cache: {
    defaultTTL: 3600,
    maxMemory: '256mb',
    keyPrefix: 'ultrathink:',
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: '请求过于频繁，请稍后再试'
  },
  api: {
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000,
  }
};

export const generateCorsOptions = () => {
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:3001', 'http://localhost:3000'];

  return {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('不允许的CORS策略'));
      }
    },
    credentials: true,
    optionsSuccessStatus: 200
  };
};
