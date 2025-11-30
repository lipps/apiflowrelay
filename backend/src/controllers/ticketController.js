import Ticket from '../models/Ticket.js';

export const createTicket = async (req, res) => {
  try {
    const { subject, category, priority, content } = req.body;

    if (!subject || !category || !content) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const ticket = new Ticket({
      userId: req.user._id,
      subject,
      category,
      priority,
      messages: [{
        sender: req.user._id,
        content
      }]
    });

    await ticket.save();

    res.status(201).json({
      success: true,
      message: '工单创建成功',
      data: {
        ticketId: ticket.ticketId,
        subject: ticket.subject,
        category: ticket.category,
        status: ticket.status,
        createdAt: ticket.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建工单失败',
      error: error.message
    });
  }
};

export const getTickets = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category } = req.query;
    const skip = (page - 1) * limit;

    const query = { userId: req.user._id };
    if (status) query.status = status;
    if (category) query.category = category;

    const tickets = await Ticket.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('assignedTo', 'username email');

    const total = await Ticket.countDocuments(query);

    res.json({
      success: true,
      data: {
        tickets,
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
      message: '获取工单列表失败',
      error: error.message
    });
  }
};

export const getTicketById = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const ticket = await Ticket.findOne({
      ticketId,
      $or: [
        { userId: req.user._id },
        { assignedTo: req.user._id }
      ]
    }).populate('userId', 'username email')
      .populate('assignedTo', 'username email')
      .populate('messages.sender', 'username email role');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: '工单不存在或无权访问'
      });
    }

    res.json({
      success: true,
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取工单详情失败',
      error: error.message
    });
  }
};

export const replyToTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: '回复内容不能为空'
      });
    }

    const ticket = await Ticket.findOne({
      ticketId,
      $or: [
        { userId: req.user._id },
        { assignedTo: req.user._id }
      ]
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: '工单不存在或无权访问'
      });
    }

    if (ticket.status === 'closed') {
      return res.status(400).json({
        success: false,
        message: '工单已关闭，无法回复'
      });
    }

    ticket.messages.push({
      sender: req.user._id,
      content
    });

    if (req.user.role === 'support' || req.user.role === 'admin') {
      ticket.status = 'in_progress';
    }

    ticket.updatedAt = new Date();
    await ticket.save();

    res.json({
      success: true,
      message: '回复成功',
      data: {
        ticketId: ticket.ticketId,
        status: ticket.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '回复失败',
      error: error.message
    });
  }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;

    const validStatuses = ['open', 'in_progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }

    const ticket = await Ticket.findOne({ ticketId });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: '工单不存在'
      });
    }

    ticket.status = status;
    ticket.updatedAt = new Date();

    if (status === 'resolved') {
      ticket.resolvedAt = new Date();
    } else if (status === 'closed') {
      ticket.closedAt = new Date();
    }

    await ticket.save();

    res.json({
      success: true,
      message: '状态更新成功',
      data: {
        ticketId: ticket.ticketId,
        status: ticket.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新状态失败',
      error: error.message
    });
  }
};

export const assignTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { assignedTo } = req.body;

    const ticket = await Ticket.findByIdAndUpdate(
      ticketId,
      {
        assignedTo,
        status: 'in_progress',
        updatedAt: new Date()
      },
      { new: true }
    ).populate('assignedTo', 'username email');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: '工单不存在'
      });
    }

    res.json({
      success: true,
      message: '工单分配成功',
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '分配工单失败',
      error: error.message
    });
  }
};

export const getAllTickets = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category, assignedTo } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (assignedTo) query.assignedTo = assignedTo;

    const tickets = await Ticket.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('userId', 'username email')
      .populate('assignedTo', 'username email');

    const total = await Ticket.countDocuments(query);

    res.json({
      success: true,
      data: {
        tickets,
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
      message: '获取工单列表失败',
      error: error.message
    });
  }
};
