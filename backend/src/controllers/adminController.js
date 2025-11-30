import User from '../models/User.js';
import ApiKey from '../models/ApiKey.js';
import Order from '../models/Order.js';
import Card from '../models/Card.js';
import UpstreamProvider from '../models/UpstreamProvider.js';
import UsageLog from '../models/UsageLog.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalOrders,
      totalRevenue,
      totalCards,
      usedCards,
      providerStats
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Order.countDocuments({ status: 'completed' }),
      Order.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Card.countDocuments(),
      Card.countDocuments({ status: 'used' }),
      UpstreamProvider.find({ isActive: true })
    ]);

    const revenue = totalRevenue[0]?.total || 0;

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers
        },
        orders: {
          total: totalOrders,
          revenue
        },
        cards: {
          total: totalCards,
          used: usedCards,
          unused: totalCards - usedCards
        },
        providers: providerStats.map(p => ({
          name: p.name,
          type: p.type,
          status: p.status,
          stats: p.stats
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取统计数据失败',
      error: error.message
    });
  }
};

export const getUsageAnalytics = async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    const now = new Date();
    let startDate;

    switch (period) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const dailyStats = await UsageLog.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          requests: { $sum: 1 },
          tokens: { $sum: '$totalTokens' },
          cost: { $sum: '$cost' },
          avgResponseTime: { $avg: '$responseTime' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const topUsers = await UsageLog.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$userId',
          requests: { $sum: 1 },
          tokens: { $sum: '$totalTokens' },
          cost: { $sum: '$cost' }
        }
      },
      { $sort: { cost: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $project: {
          userId: '$_id',
          username: { $arrayElemAt: ['$user.username', 0] },
          requests: 1,
          tokens: 1,
          cost: 1
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        period,
        dailyStats,
        topUsers
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取分析数据失败',
      error: error.message
    });
  }
};

export const getSystemHealth = async (req, res) => {
  try {
    const providers = await UpstreamProvider.find({ isActive: true });
    const recentErrors = await UsageLog.find({
      status: 'error',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }).sort({ createdAt: -1 }).limit(20);

    const health = {
      providers: providers.map(p => ({
        name: p.name,
        type: p.type,
        status: p.status,
        successRate: p.stats.successRate,
        avgResponseTime: p.stats.avgResponseTime,
        lastUsedAt: p.stats.lastUsedAt
      })),
      errors: {
        count: recentErrors.length,
        recent: recentErrors
      }
    };

    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取系统健康状态失败',
      error: error.message
    });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    if (role) {
      query.role = role;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取用户列表失败',
      error: error.message
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, isActive, balance } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        ...(role && { role }),
        ...(isActive !== undefined && { isActive }),
        ...(balance !== undefined && { balance }),
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      message: '用户更新成功',
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新用户失败',
      error: error.message
    });
  }
};
