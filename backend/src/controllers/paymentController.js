import Order from '../models/Order.js';
import User from '../models/User.js';

export const createOrder = async (req, res) => {
  try {
    const { amount, credits, paymentMethod } = req.body;

    if (!amount || !credits || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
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

    const query = { userId: req.user._id };
    if (status) query.status = status;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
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

export const processPayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { transactionId } = req.body;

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

    if (order.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: '订单已完成'
      });
    }

    order.status = 'completed';
    order.transactionId = transactionId;
    order.completedAt = new Date();
    await order.save();

    const user = await User.findById(req.user._id);
    user.balance += order.credits;
    user.updatedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: '支付成功',
      data: {
        orderId: order.orderId,
        status: order.status,
        creditsAdded: order.credits,
        newBalance: user.balance
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '支付处理失败',
      error: error.message
    });
  }
};

export const webhookHandler = async (req, res) => {
  try {
    const { orderId, transactionId, status } = req.body;

    const order = await Order.findOne({ orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      });
    }

    if (status === 'success') {
      order.status = 'completed';
      order.transactionId = transactionId;
      order.completedAt = new Date();
      await order.save();

      const user = await User.findById(order.userId);
      user.balance += order.credits;
      await user.save();
    } else {
      order.status = 'failed';
      await order.save();
    }

    res.json({
      success: true,
      message: 'Webhook处理成功'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Webhook处理失败',
      error: error.message
    });
  }
};
