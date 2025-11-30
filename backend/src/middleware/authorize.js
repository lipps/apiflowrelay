export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: '未认证的用户'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: '权限不足'
      });
    }

    next();
  };
};

export const checkApiKeyPermission = (permission) => {
  return (req, res, next) => {
    if (!req.apiKey) {
      return res.status(401).json({
        success: false,
        message: '未认证的API请求'
      });
    }

    if (!req.apiKey.permissions.includes(permission) && !req.apiKey.permissions.includes('all')) {
      return res.status(403).json({
        success: false,
        message: `缺少权限: ${permission}`
      });
    }

    next();
  };
};
