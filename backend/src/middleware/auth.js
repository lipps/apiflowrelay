import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: '无效的认证令牌'
      });
    }

    const user = await User.findById(decoded.userId).select('-password');

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: '用户不存在或已被禁用'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: '认证失败'
    });
  }
};

export const authenticateApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: '未提供API密钥'
      });
    }

    const ApiKey = (await import('../models/ApiKey.js')).default;
    const keyDoc = await ApiKey.findOne({ key: apiKey }).populate('userId');

    if (!keyDoc || keyDoc.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '无效或已禁用的API密钥'
      });
    }

    if (keyDoc.expiresAt && keyDoc.expiresAt < new Date()) {
      return res.status(401).json({
        success: false,
        message: 'API密钥已过期'
      });
    }

    req.apiKey = keyDoc;
    req.user = keyDoc.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'API密钥验证失败'
    });
  }
};
