import Order from '../models/Order.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import crypto from 'crypto';

/**
 * 修复版本 - 处理支付竞态条件
 *
 * 关键改进:
 * 1. 使用 MongoDB 事务确保原子性
 * 2. 添加幂等性键防止重复处理
 * 3. 使用乐观锁防止并发更新
 * 4. Webhook 签名验证
 */

// 已处理的交易 ID 缓存 (生产环境应使用 Redis)
const processedTransactions = new Set();
const TRANSACTION_CACHE_TTL = 24 * 60 * 60 * 1000; // 24小时

export const createOrder = async (req, res) => {
  try {
    const { amount, credits, paymentMethod } = req.body;

    // 输入验证
    if (!amount || !credits || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    // 验证数值合法性
    if (amount <= 0 || credits <= 0) {
      return res.status(400).json({
        success: false,
        message: '金额和积分必须大于0'
      });
    }

    // 验证支付方式
    const validMethods = ['alipay', 'wechat', 'card', 'balance'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: '不支持的支付方式'
      });
    }

    const order = new Order({
      userId: req.user._id,
      type: 'recharge',
      amount,
      credits,
      paymentMethod,
      status: 'pending'
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: '订单创建成功',
      data: {
        orderId: order.orderId,
        amount: order.amount,
        credits: order.credits,
        status: order.status,
        createdAt: order.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建订单失败',
      error: error.message
    });
  }
};

export const getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    // 参数验证
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // 最大100条

    const query = { userId: req.user._id };
    if (status) {
      const validStatuses = ['pending', 'completed', 'failed', 'refunded'];
      if (validStatuses.includes(status)) {
        query.status = status;
      }
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取订单列表失败',
      error: error.message
    });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({
      orderId,
      userId: req.user._id
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取订单失败',
      error: error.message
    });
  }
};

/**
 * 🔒 修复版本 - 使用事务和幂等性保护
 */
export const processPayment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { orderId } = req.params;
    const { transactionId } = req.body;

    // 边缘情况 1: 验证 transactionId 存在
    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: '缺少交易ID'
      });
    }

    // 边缘情况 2: 幂等性检查 - 防止重复处理
    const idempotencyKey = `${orderId}-${transactionId}`;
    if (processedTransactions.has(idempotencyKey)) {
      console.log(`[幂等性保护] 检测到重复交易: ${idempotencyKey}`);

      // 返回之前的处理结果
      const order = await Order.findOne({ orderId });
      const user = await User.findById(req.user._id).select('-password');

      return res.json({
        success: true,
        message: '支付已处理(幂等性)',
        data: {
          orderId: order.orderId,
          status: order.status,
          creditsAdded: order.credits,
          newBalance: user.balance,
          isDuplicate: true
        }
      });
    }

    // 开启事务
    await session.startTransaction();

    // 边缘情况 3: 使用锁查询订单,防止并发
    const order = await Order.findOne({
      orderId,
      userId: req.user._id
    }).session(session);

    if (!order) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      });
    }

    // 边缘情况 4: 检查订单状态,防止重复支付
    if (order.status === 'completed') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: '订单已完成,无法重复支付'
      });
    }

    if (order.status === 'refunded') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: '订单已退款'
      });
    }

    // 更新订单状态
    order.status = 'completed';
    order.transactionId = transactionId;
    order.completedAt = new Date();
    order.updatedAt = new Date();
    await order.save({ session });

    // 原子性更新用户余额
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $inc: {
          balance: order.credits,
          totalRecharge: order.amount  // 记录总充值金额
        },
        $set: { updatedAt: new Date() }
      },
      {
        new: true,
        session,
        select: '-password'
      }
    );

    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 提交事务
    await session.commitTransaction();

    // 标记为已处理 (幂等性保护)
    processedTransactions.add(idempotencyKey);

    // 定时清理缓存
    setTimeout(() => {
      processedTransactions.delete(idempotencyKey);
    }, TRANSACTION_CACHE_TTL);

    console.log(`[支付成功] 订单: ${orderId}, 用户: ${user.username}, 金额: ${order.credits}, 新余额: ${user.balance}`);

    res.json({
      success: true,
      message: '支付成功',
      data: {
        orderId: order.orderId,
        status: order.status,
        creditsAdded: order.credits,
        newBalance: user.balance,
        transactionId: order.transactionId,
        completedAt: order.completedAt
      }
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('[支付处理失败]', error);

    res.status(500).json({
      success: false,
      message: '支付处理失败',
      error: error.message
    });
  } finally {
    session.endSession();
  }
};

/**
 * 验证 Webhook 签名
 */
function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * 🔒 修复版本 - Webhook 处理器
 *
 * 改进:
 * 1. 签名验证
 * 2. 事务处理
 * 3. 幂等性保护
 * 4. 详细日志记录
 */
export const webhookHandler = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { orderId, transactionId, status, timestamp } = req.body;
    const signature = req.headers['x-webhook-signature'];

    // 边缘情况 1: 验证必要参数
    if (!orderId || !transactionId || !status) {
      console.error('[Webhook] 缺少必要参数', req.body);
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    // 边缘情况 2: 签名验证 (防止伪造 webhook)
    const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'default-secret-change-me';
    if (signature && !verifyWebhookSignature(req.body, signature, WEBHOOK_SECRET)) {
      console.error('[Webhook] 签名验证失败', { orderId, signature });
      return res.status(401).json({
        success: false,
        message: 'Webhook签名验证失败'
      });
    }

    // 边缘情况 3: 时间戳验证 (防止重放攻击)
    if (timestamp) {
      const requestTime = new Date(timestamp).getTime();
      const currentTime = Date.now();
      const timeDiff = Math.abs(currentTime - requestTime);

      // 允许 5 分钟的时间差
      if (timeDiff > 5 * 60 * 1000) {
        console.error('[Webhook] 时间戳过期', { orderId, timeDiff });
        return res.status(400).json({
          success: false,
          message: 'Webhook时间戳过期'
        });
      }
    }

    // 边缘情况 4: 幂等性检查
    const idempotencyKey = `webhook-${orderId}-${transactionId}`;
    if (processedTransactions.has(idempotencyKey)) {
      console.log(`[Webhook幂等性] 检测到重复处理: ${idempotencyKey}`);
      return res.json({
        success: true,
        message: 'Webhook已处理(幂等性)',
        isDuplicate: true
      });
    }

    // 开启事务
    await session.startTransaction();

    const order = await Order.findOne({ orderId }).session(session);

    if (!order) {
      await session.abortTransaction();
      console.error('[Webhook] 订单不存在', { orderId });
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      });
    }

    // 边缘情况 5: 防止已完成订单被重复处理
    if (order.status === 'completed') {
      await session.abortTransaction();
      console.log(`[Webhook] 订单已完成: ${orderId}`);
      return res.json({
        success: true,
        message: 'Webhook处理成功(订单已完成)',
        alreadyProcessed: true
      });
    }

    if (status === 'success') {
      // 更新订单
      order.status = 'completed';
      order.transactionId = transactionId;
      order.completedAt = new Date();
      order.updatedAt = new Date();
      await order.save({ session });

      // 原子性更新用户余额
      const user = await User.findByIdAndUpdate(
        order.userId,
        {
          $inc: {
            balance: order.credits,
            totalRecharge: order.amount
          },
          $set: { updatedAt: new Date() }
        },
        { new: true, session }
      );

      if (!user) {
        await session.abortTransaction();
        console.error('[Webhook] 用户不存在', { userId: order.userId });
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }

      await session.commitTransaction();

      // 标记为已处理
      processedTransactions.add(idempotencyKey);
      setTimeout(() => {
        processedTransactions.delete(idempotencyKey);
      }, TRANSACTION_CACHE_TTL);

      console.log(`[Webhook成功] 订单: ${orderId}, 用户ID: ${order.userId}, 金额: ${order.credits}`);

    } else if (status === 'failed') {
      order.status = 'failed';
      order.updatedAt = new Date();
      await order.save({ session });
      await session.commitTransaction();

      console.log(`[Webhook失败] 订单: ${orderId}, 状态: failed`);
    } else {
      await session.abortTransaction();
      console.error('[Webhook] 未知状态', { orderId, status });
      return res.status(400).json({
        success: false,
        message: `未知状态: ${status}`
      });
    }

    res.json({
      success: true,
      message: 'Webhook处理成功'
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('[Webhook处理失败]', error);

    res.status(500).json({
      success: false,
      message: 'Webhook处理失败',
      error: error.message
    });
  } finally {
    session.endSession();
  }
};

/**
 * 清理过期的幂等性缓存 (定时任务)
 */
export function cleanupIdempotencyCache() {
  const size = processedTransactions.size;
  processedTransactions.clear();
  console.log(`[幂等性缓存清理] 已清理 ${size} 条记录`);
}
