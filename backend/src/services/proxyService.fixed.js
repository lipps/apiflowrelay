import { ProviderFactory } from './providerFactory.js';
import UsageLog from '../models/UsageLog.js';
import UpstreamProvider from '../models/UpstreamProvider.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * 修复版本 - ProxyService
 *
 * 关键改进:
 * 1. ✅ 修复 Token 成本计算 - 分别计算 input 和 output
 * 2. ✅ 优化 Provider 重试逻辑 - 排除已失败的节点
 * 3. ✅ 添加断路器模式
 * 4. ✅ 完善错误处理和边缘情况
 */

// 断路器 - 记录失败的 provider (生产环境应使用 Redis)
const circuitBreaker = new Map(); // providerId -> { failures, lastFailTime }
const CIRCUIT_BREAKER_THRESHOLD = 3; // 失败3次后触发断路器
const CIRCUIT_BREAKER_TIMEOUT = 60000; // 1分钟后重试

export class ProxyService {
  /**
   * ✅ 修复版本 - 排除失败节点的重试逻辑
   */
  async chat(requestId, messages, model, providerType, userId, apiKeyId) {
    const startTime = Date.now();
    const excludedProviders = new Set(); // 记录已失败的 provider

    try {
      let providerId;
      let providerInstance;
      let attempt = 0;
      const maxAttempts = 3;
      let lastError;

      while (attempt < maxAttempts) {
        try {
          // 边缘情况 1: 选择 provider 时排除已失败和断路器打开的节点
          providerId = await ProviderFactory.selectProvider(
            providerType,
            excludedProviders
          );

          // 边缘情况 2: 检查断路器状态
          if (this.isCircuitBreakerOpen(providerId)) {
            console.log(`[断路器] Provider ${providerId} 断路器打开,跳过`);
            excludedProviders.add(providerId);
            attempt++;
            continue;
          }

          providerInstance = await ProviderFactory.getProvider(providerId);
          break; // 成功获取 provider
        } catch (error) {
          console.error(`[Provider选择失败] Attempt ${attempt + 1}:`, error.message);

          if (providerId) {
            excludedProviders.add(providerId); // 边缘情况 3: 排除失败的 provider
            this.recordProviderFailure(providerId);
          }

          lastError = error;
          attempt++;

          if (attempt >= maxAttempts) {
            throw new Error(`所有 Provider 选择失败: ${lastError.message}`);
          }

          // 指数退避
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
        }
      }

      // 边缘情况 4: 验证 messages 参数
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        throw new Error('Invalid messages parameter');
      }

      // 调用上游 API
      const result = await providerInstance.chat(messages, model);

      // 边缘情况 5: 验证响应数据
      if (!result || !result.data) {
        throw new Error('Invalid response from provider');
      }

      const provider = await UpstreamProvider.findById(providerId);

      // 边缘情况 6: Provider 可能被删除
      if (!provider) {
        throw new Error(`Provider ${providerId} not found`);
      }

      // ✅ 修复: 正确获取 token 使用量
      const inputTokens = result.data.usage?.input_tokens ||
                         result.data.usage?.prompt_tokens ||
                         0;
      const outputTokens = result.data.usage?.output_tokens ||
                          result.data.usage?.completion_tokens ||
                          0;
      const totalTokens = inputTokens + outputTokens;

      // ✅ 修复: 使用正确的成本计算方法
      const cost = this.calculateCostFixed(inputTokens, outputTokens, provider);

      // 记录成功,重置断路器
      this.recordProviderSuccess(providerId);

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
        successRequests: 1,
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
      console.error('[Chat请求失败]', error);

      await this.recordUsage({
        userId,
        apiKeyId,
        providerId: providerId || null,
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

  /**
   * ❌ 原始版本 - 错误的成本计算
   */
  calculateCost(totalTokens, provider) {
    const costPerToken = (provider.pricing.inputPerToken + provider.pricing.outputPerToken) / 2;
    return totalTokens * costPerToken;
  }

  /**
   * ✅ 修复版本 - 正确的成本计算
   *
   * 修复说明:
   * - 分别计算 input 和 output token 的成本
   * - 处理 pricing 可能为 null/undefined 的情况
   * - 添加边界条件检查
   *
   * @param {number} inputTokens - 输入 token 数量
   * @param {number} outputTokens - 输出 token 数量
   * @param {Object} provider - Provider 对象
   * @returns {number} 总成本
   */
  calculateCostFixed(inputTokens, outputTokens, provider) {
    // 边缘情况 1: 验证参数
    if (typeof inputTokens !== 'number' || typeof outputTokens !== 'number') {
      console.error('[成本计算] Token参数类型错误', { inputTokens, outputTokens });
      return 0;
    }

    if (inputTokens < 0 || outputTokens < 0) {
      console.error('[成本计算] Token数量不能为负数', { inputTokens, outputTokens });
      return 0;
    }

    // 边缘情况 2: 验证 provider 和 pricing
    if (!provider || !provider.pricing) {
      console.error('[成本计算] Provider或pricing不存在', {
        providerId: provider?._id,
        hasPricing: !!provider?.pricing
      });
      return 0;
    }

    const { pricing } = provider;

    // 边缘情况 3: 使用默认值防止 undefined
    const inputCostPerToken = pricing.inputPerToken || 0;
    const outputCostPerToken = pricing.outputPerToken || 0;

    // 边缘情况 4: 验证定价数据
    if (typeof inputCostPerToken !== 'number' || typeof outputCostPerToken !== 'number') {
      console.error('[成本计算] 定价数据类型错误', pricing);
      return 0;
    }

    // ✅ 正确计算: 分别计算 input 和 output 成本
    const inputCost = inputTokens * inputCostPerToken;
    const outputCost = outputTokens * outputCostPerToken;
    const totalCost = inputCost + outputCost;

    // 边缘情况 5: 防止计算结果异常
    if (!Number.isFinite(totalCost) || totalCost < 0) {
      console.error('[成本计算] 计算结果异常', {
        inputTokens,
        outputTokens,
        inputCostPerToken,
        outputCostPerToken,
        totalCost
      });
      return 0;
    }

    // 日志记录 (方便调试)
    if (process.env.NODE_ENV === 'development') {
      console.log('[成本计算]', {
        provider: provider.name,
        inputTokens,
        outputTokens,
        inputCostPerToken,
        outputCostPerToken,
        inputCost: inputCost.toFixed(6),
        outputCost: outputCost.toFixed(6),
        totalCost: totalCost.toFixed(6)
      });
    }

    return totalCost;
  }

  /**
   * 断路器 - 记录 provider 失败
   */
  recordProviderFailure(providerId) {
    const current = circuitBreaker.get(providerId) || { failures: 0, lastFailTime: null };
    current.failures++;
    current.lastFailTime = Date.now();

    circuitBreaker.set(providerId, current);

    if (current.failures >= CIRCUIT_BREAKER_THRESHOLD) {
      console.warn(`[断路器] Provider ${providerId} 失败次数达到阈值 ${current.failures}, 断路器打开`);
    }
  }

  /**
   * 断路器 - 记录 provider 成功
   */
  recordProviderSuccess(providerId) {
    circuitBreaker.delete(providerId);
  }

  /**
   * 断路器 - 检查是否打开
   */
  isCircuitBreakerOpen(providerId) {
    const state = circuitBreaker.get(providerId);

    if (!state) {
      return false;
    }

    // 失败次数未达到阈值
    if (state.failures < CIRCUIT_BREAKER_THRESHOLD) {
      return false;
    }

    // 超时后允许重试
    const elapsed = Date.now() - state.lastFailTime;
    if (elapsed > CIRCUIT_BREAKER_TIMEOUT) {
      console.log(`[断路器] Provider ${providerId} 超时重置`);
      circuitBreaker.delete(providerId);
      return false;
    }

    return true;
  }

  async recordUsage(data) {
    try {
      const usageLog = new UsageLog(data);
      await usageLog.save();
    } catch (error) {
      console.error('[记录使用日志失败]', error);
      // 不抛出错误,避免影响主流程
    }
  }

  async updateProviderStats(providerId, stats) {
    try {
      const updateFields = {
        $inc: {
          'stats.totalRequests': stats.totalRequests,
          'stats.totalTokens': stats.totalTokens,
          'stats.totalCost': stats.totalCost
        },
        $set: {
          'stats.lastUsedAt': new Date()
        }
      };

      // 边缘情况: 成功请求单独统计
      if (stats.successRequests) {
        updateFields.$inc['stats.successRequests'] = stats.successRequests;
      }

      // 边缘情况: 响应时间使用加权平均
      if (stats.responseTime) {
        const provider = await UpstreamProvider.findById(providerId);
        if (provider && provider.stats) {
          const oldAvg = provider.stats.avgResponseTime || 0;
          const oldCount = provider.stats.totalRequests || 0;
          const newAvg = (oldAvg * oldCount + stats.responseTime) / (oldCount + 1);
          updateFields.$set['stats.avgResponseTime'] = newAvg;
        } else {
          updateFields.$set['stats.avgResponseTime'] = stats.responseTime;
        }
      }

      await UpstreamProvider.findByIdAndUpdate(providerId, updateFields);
    } catch (error) {
      console.error('[更新Provider统计失败]', error);
    }
  }

  async updateApiKeyStats(apiKeyId, tokens, cost) {
    try {
      const ApiKey = (await import('../models/ApiKey.js')).default;

      // 边缘情况: 需要检查日期边界来重置 dailyUsage
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const apiKey = await ApiKey.findById(apiKeyId);

      if (!apiKey) {
        console.error('[更新API Key统计] API Key不存在', apiKeyId);
        return;
      }

      // 检查是否需要重置 dailyUsage
      const lastUsed = apiKey.lastUsedAt ? new Date(apiKey.lastUsedAt) : null;
      const lastUsedDay = lastUsed
        ? new Date(lastUsed.getFullYear(), lastUsed.getMonth(), lastUsed.getDate())
        : null;

      const updateFields = {
        $inc: {
          totalRequests: 1,
          totalTokens: tokens,
          totalCost: cost
        },
        $set: {
          lastUsedAt: now
        }
      };

      // 如果是新的一天,重置 dailyUsage
      if (!lastUsedDay || lastUsedDay < today) {
        updateFields.$set.dailyUsage = tokens;
        console.log(`[API Key统计] 重置每日使用量: ${apiKeyId}`);
      } else {
        updateFields.$inc.dailyUsage = tokens;
      }

      // 月度使用量同理
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastUsedMonth = lastUsed
        ? new Date(lastUsed.getFullYear(), lastUsed.getMonth(), 1)
        : null;

      if (!lastUsedMonth || lastUsedMonth < thisMonth) {
        updateFields.$set.monthlyUsage = tokens;
        console.log(`[API Key统计] 重置每月使用量: ${apiKeyId}`);
      } else {
        updateFields.$inc.monthlyUsage = tokens;
      }

      await ApiKey.findByIdAndUpdate(apiKeyId, updateFields);
    } catch (error) {
      console.error('[更新API Key统计失败]', error);
    }
  }

  generateRequestId() {
    return `req_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  async getUsageStats(userId, startDate, endDate) {
    // 边缘情况: 验证日期参数
    if (!(startDate instanceof Date) || !(endDate instanceof Date)) {
      throw new Error('Invalid date parameters');
    }

    if (startDate > endDate) {
      throw new Error('Start date must be before end date');
    }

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
          avgResponseTime: { $avg: '$responseTime' },
          successCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'success'] }, 1, 0]
            }
          },
          errorCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'error'] }, 1, 0]
            }
          }
        }
      }
    ]);

    return stats[0] || {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      avgResponseTime: 0,
      successCount: 0,
      errorCount: 0
    };
  }

  /**
   * 获取断路器状态 (用于监控)
   */
  getCircuitBreakerStatus() {
    const status = [];
    for (const [providerId, state] of circuitBreaker.entries()) {
      status.push({
        providerId,
        failures: state.failures,
        lastFailTime: new Date(state.lastFailTime),
        isOpen: this.isCircuitBreakerOpen(providerId)
      });
    }
    return status;
  }
}

export default new ProxyService();
