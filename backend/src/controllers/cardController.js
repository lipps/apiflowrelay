import cardService from '../services/cardService.js';

export const generateCards = async (req, res) => {
  try {
    const { type, amount, credits, quantity, expiresInDays } = req.body;

    if (!type || !amount || !credits || !quantity) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const batchId = `BATCH-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    const result = await cardService.generateCards(
      batchId,
      type,
      amount,
      credits,
      quantity,
      expiresInDays
    );

    res.status(201).json({
      success: true,
      message: '卡密生成成功',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '生成卡密失败',
      error: error.message
    });
  }
};

export const useCard = async (req, res) => {
  try {
    const { cardKey } = req.body;

    if (!cardKey) {
      return res.status(400).json({
        success: false,
        message: '请输入卡密'
      });
    }

    const result = await cardService.useCard(cardKey, req.user._id);

    res.json({
      success: true,
      message: '卡密使用成功',
      data: result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getCardsByBatch = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { status, page = 1, limit = 10 } = req.query;

    const result = await cardService.getCardsByBatch(batchId, status, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取卡密列表失败',
      error: error.message
    });
  }
};

export const getUserCards = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await cardService.getUserCards(req.user._id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取我的卡密失败',
      error: error.message
    });
  }
};

export const getCardStats = async (req, res) => {
  try {
    const stats = await cardService.getCardStats();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取统计数据失败',
      error: error.message
    });
  }
};

export const cleanExpiredCards = async (req, res) => {
  try {
    const deletedCount = await cardService.cleanExpiredCards();

    res.json({
      success: true,
      message: `已清理 ${deletedCount} 张过期卡密`,
      data: { deletedCount }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '清理过期卡密失败',
      error: error.message
    });
  }
};
