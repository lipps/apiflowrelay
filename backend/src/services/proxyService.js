import { ProviderFactory } from './providerFactory.js';
import UsageLog from '../models/UsageLog.js';
import UpstreamProvider from '../models/UpstreamProvider.js';
import { v4 as uuidv4 } from 'uuid';

export class ProxyService {
  async chat(requestId, messages, model, providerType, userId, apiKeyId) {
    const startTime = Date.now();

    try {
      let providerId;
      let providerInstance;
      let attempt = 0;
      const maxAttempts = 3;

      while (attempt < maxAttempts) {
        try {
          providerId = await ProviderFactory.selectProvider(providerType);
          providerInstance = await ProviderFactory.getProvider(providerId);
          break;
        } catch (error) {
          attempt++;
          if (attempt >= maxAttempts) {
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }

      const result = await providerInstance.chat(messages, model);

      const provider = await UpstreamProvider.findById(providerId);
      const inputTokens = result.data.usage?.input_tokens || 0;
      const outputTokens = result.data.usage?.output_tokens || 0;
      const totalTokens = inputTokens + outputTokens;
      const cost = this.calculateCost(totalTokens, provider);

      await this.recordUsage({
        userId,
        apiKeyId,
        providerId,
        requestId,
        endpoint: '/v1/chat/completions',
        model,
        inputTokens,
        outputTokens,
        totalTokens,
        cost,
        responseTime: result.responseTime,
        status: 'success'
      });

      await this.updateProviderStats(providerId, {
        totalRequests: 1,
        totalTokens,
        totalCost: cost,
        responseTime: result.responseTime
      });

      await this.updateApiKeyStats(apiKeyId, totalTokens, cost);

      return {
        success: true,
        data: {
          id: requestId,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model,
          choices: [{
            index: 0,
            message: {
              role: 'assistant',
              content: result.data.content
            },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: inputTokens,
            completion_tokens: outputTokens,
            total_tokens: totalTokens
          }
        }
      };
    } catch (error) {
      await this.recordUsage({
        userId,
        apiKeyId,
        providerId: null,
        requestId,
        endpoint: '/v1/chat/completions',
        model,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        cost: 0,
        responseTime: Date.now() - startTime,
        status: 'error',
        errorMessage: error.message
      });

      return {
        success: false,
        error: error.message,
        responseTime: Date.now() - startTime
      };
    }
  }

  calculateCost(totalTokens, provider) {
    const costPerToken = (provider.pricing.inputPerToken + provider.pricing.outputPerToken) / 2;
    return totalTokens * costPerToken;
  }

  async recordUsage(data) {
    const usageLog = new UsageLog(data);
    await usageLog.save();
  }

  async updateProviderStats(providerId, stats) {
    await UpstreamProvider.findByIdAndUpdate(providerId, {
      $inc: {
        'stats.totalRequests': stats.totalRequests,
        'stats.totalTokens': stats.totalTokens,
        'stats.totalCost': stats.totalCost
      },
      'stats.lastUsedAt': new Date(),
      $set: {
        'stats.avgResponseTime': stats.responseTime
      }
    });
  }

  async updateApiKeyStats(apiKeyId, tokens, cost) {
    const ApiKey = (await import('../models/ApiKey.js')).default;
    await ApiKey.findByIdAndUpdate(apiKeyId, {
      $inc: {
        totalRequests: 1,
        totalTokens: tokens,
        totalCost: cost,
        dailyUsage: tokens,
        monthlyUsage: tokens
      },
      $set: {
        lastUsedAt: new Date()
      }
    });
  }

  generateRequestId() {
    return `req_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  async getUsageStats(userId, startDate, endDate) {
    const match = {
      userId,
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    };

    const stats = await UsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          totalTokens: { $sum: '$totalTokens' },
          totalCost: { $sum: '$cost' },
          avgResponseTime: { $avg: '$responseTime' }
        }
      }
    ]);

    return stats[0] || {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      avgResponseTime: 0
    };
  }
}

export default new ProxyService();
