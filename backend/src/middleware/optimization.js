import compression from 'compression';

export const enableCompression = () => {
  return compression({
    filter: (req, res) => {
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    },
    threshold: 1024
  });
};

export const addSecurityHeaders = () => {
  return (req, res, next) => {
    res.setHeader('X-DNS-Prefetch-Control', 'on');
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  };
};

export const responseTime = () => {
  return (req, res, next) => {
    const start = process.hrtime.bigint();

    res.on('finish', () => {
      const end = process.hrtime.bigint();
      const duration = Number(end - start) / 1e6;

      res.setHeader('X-Response-Time', `${duration.toFixed(2)}ms`);
    });

    next();
  };
};
