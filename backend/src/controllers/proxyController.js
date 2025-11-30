import proxyService from '../services/proxyService.js';

export const chatCompletions = async (req, res) => {
  try {
    const { messages, model = 'gpt-4', provider } = req.body;
    const requestId = proxyService.generateRequestId();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          message: '消息不能为空'
        }
      });
    }

    const result = await proxyService.chat(
      requestId,
      messages,
      model,
      provider,
      req.user._id,
      req.apiKey._id
    );

    if (result.success) {
      res.json(result.data);
    } else {
      res.status(500).json({
        success: false,
        error: {
          message: result.error
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: error.message
      }
    });
  }
};

export const completions = async (req, res) => {
  try {
    const { prompt, model = 'gpt-4', provider } = req.body;
    const requestId = proxyService.generateRequestId();

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: {
          message: '提示词不能为空'
        }
      });
    }

    const messages = [{ role: 'user', content: prompt }];
    const result = await proxyService.chat(
      requestId,
      messages,
      model,
      provider,
      req.user._id,
      req.apiKey._id
    );

    if (result.success) {
      res.json(result.data);
    } else {
      res.status(500).json({
        success: false,
        error: {
          message: result.error
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: error.message
      }
    });
  }
};

export const getUsageStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    const stats = await proxyService.getUsageStats(req.user._id, start, end);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
