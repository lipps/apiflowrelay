import UpstreamProvider from '../models/UpstreamProvider.js';
import { AWSProvider } from '../providers/awsProvider.js';
import { AzureProvider } from '../providers/azureProvider.js';
import { GeminiProvider } from '../providers/geminiProvider.js';

/**
 * 修复版本 - ProviderFactory
 *
 * 关键改进:
 * 1. ✅ 支持排除已失败的 provider
 * 2. ✅ 优化 provider 选择算法
 * 3. ✅ 添加健康检查
 * 4. ✅ 完善错误处理
 */

export class ProviderFactory {
  static async getProvider(providerId) {
    // 边缘情况 1: 验证 providerId
    if (!providerId) {
      throw new Error('Provider ID is required');
    }

    const provider = await UpstreamProvider.findById(providerId);

    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    if (!provider.isActive) {
      throw new Error(`Provider ${providerId} is inactive`);
    }

    // 边缘情况 2: 验证配置完整性
    if (!provider.config) {
      throw new Error(`Provider ${providerId} has no config`);
    }

    const config = {
      apiKey: provider.config.apiKey,
      endpoint: provider.config.endpoint,
      region: provider.config.region,
      maxTokens: provider.config.maxTokens || 4096,
      timeout: provider.config.timeout || 30000,
      retryAttempts: provider.config.retryAttempts || 3
    };

    // 边缘情况 3: 验证必要的配置项
    if (!config.apiKey) {
      throw new Error(`Provider ${providerId} has no API key configured`);
    }

    switch (provider.type) {
      case 'aws':
        return new AWSProvider(config);
      case 'azure':
        return new AzureProvider(config);
      case 'gemini':
        return new GeminiProvider(config);
      default:
        throw new Error(`Unsupported provider type: ${provider.type}`);
    }
  }

  /**
   * ✅ 修复版本 - 支持排除已失败的 provider
   *
   * @param {string} type - Provider 类型
   * @param {Set<string>} excludedIds - 要排除的 provider ID 集合
   * @returns {Array} Provider 列表
   */
  static async getProvidersByType(type, excludedIds = new Set()) {
    // 边缘情况 1: 验证 type 参数
    const validTypes = ['aws', 'azure', 'gemini'];
    if (!validTypes.includes(type)) {
      throw new Error(`Invalid provider type: ${type}. Must be one of: ${validTypes.join(', ')}`);
    }

    const query = {
      type,
      isActive: true,
      status: 'active'
    };

    // ✅ 排除已失败的 provider
    if (excludedIds.size > 0) {
      query._id = { $nin: Array.from(excludedIds) };
    }

    const providers = await UpstreamProvider.find(query).sort({ priority: 1 });

    // 边缘情况 2: 所有 provider 都被排除
    if (providers.length === 0) {
      if (excludedIds.size > 0) {
        throw new Error(`No available providers for type ${type} after excluding ${excludedIds.size} failed providers`);
      } else {
        throw new Error(`No active providers found for type: ${type}`);
      }
    }

    return providers.map(provider => ({
      id: provider._id,
      name: provider.name,
      weight: provider.weight || 1, // 边缘情况 3: 默认权重
      priority: provider.priority || 0
    }));
  }

  static async getAvailableProviders() {
    const providers = await UpstreamProvider.find({
      isActive: true,
      status: 'active'
    }).sort({ priority: 1 });

    return providers;
  }

  /**
   * ❌ 原始版本 - 简单随机选择
   */
  static async selectProviderOld(type) {
    const providers = await this.getProvidersByType(type);

    if (providers.length === 0) {
      throw new Error(`No available providers for type: ${type}`);
    }

    const totalWeight = providers.reduce((sum, p) => sum + p.weight, 0);
    let random = Math.random() * totalWeight;

    for (const provider of providers) {
      random -= provider.weight;
      if (random <= 0) {
        return provider.id;
      }
    }

    return providers[0].id;
  }

  /**
   * ✅ 修复版本 - 支持排除失败节点的智能选择
   *
   * @param {string} type - Provider 类型
   * @param {Set<string>} excludedIds - 要排除的 provider ID 集合
   * @returns {string} 选中的 provider ID
   */
  static async selectProvider(type, excludedIds = new Set()) {
    const providers = await this.getProvidersByType(type, excludedIds);

    if (providers.length === 0) {
      throw new Error(`No available providers for type: ${type}`);
    }

    // 边缘情况 1: 只有一个可用 provider
    if (providers.length === 1) {
      console.log(`[Provider选择] 仅1个可用: ${providers[0].name} (${providers[0].id})`);
      return providers[0].id;
    }

    // ✅ 加权随机选择算法
    const totalWeight = providers.reduce((sum, p) => sum + (p.weight || 1), 0);

    // 边缘情况 2: 所有权重都为 0
    if (totalWeight === 0) {
      console.warn('[Provider选择] 所有权重为0,使用随机选择');
      const randomIndex = Math.floor(Math.random() * providers.length);
      return providers[randomIndex].id;
    }

    let random = Math.random() * totalWeight;

    for (const provider of providers) {
      random -= (provider.weight || 1);
      if (random <= 0) {
        console.log(`[Provider选择] 选中: ${provider.name} (ID: ${provider.id}, 权重: ${provider.weight})`);

        if (excludedIds.size > 0) {
          console.log(`[Provider选择] 已排除 ${excludedIds.size} 个失败节点`);
        }

        return provider.id;
      }
    }

    // 边缘情况 3: 浮点数精度问题,返回最后一个
    console.log(`[Provider选择] 降级到最后一个: ${providers[providers.length - 1].name}`);
    return providers[providers.length - 1].id;
  }

  /**
   * 健康检查 - 检查 provider 配置是否有效
   *
   * @param {string} providerId - Provider ID
   * @returns {Object} 健康状态
   */
  static async healthCheck(providerId) {
    try {
      const provider = await UpstreamProvider.findById(providerId);

      if (!provider) {
        return {
          healthy: false,
          reason: 'Provider not found'
        };
      }

      if (!provider.isActive) {
        return {
          healthy: false,
          reason: 'Provider is inactive'
        };
      }

      if (provider.status !== 'active') {
        return {
          healthy: false,
          reason: `Provider status is ${provider.status}`
        };
      }

      if (!provider.config || !provider.config.apiKey) {
        return {
          healthy: false,
          reason: 'Missing API key configuration'
        };
      }

      // 检查统计数据
      const stats = provider.stats || {};
      const successRate = stats.totalRequests > 0
        ? ((stats.successRequests || 0) / stats.totalRequests) * 100
        : 100;

      return {
        healthy: true,
        providerId: provider._id,
        name: provider.name,
        type: provider.type,
        successRate: successRate.toFixed(2) + '%',
        totalRequests: stats.totalRequests || 0,
        avgResponseTime: stats.avgResponseTime || 0,
        lastUsed: stats.lastUsedAt
      };
    } catch (error) {
      return {
        healthy: false,
        reason: error.message
      };
    }
  }

  /**
   * 批量健康检查
   *
   * @param {string} type - Provider 类型 (可选)
   * @returns {Array} 所有 provider 的健康状态
   */
  static async healthCheckAll(type = null) {
    const query = {
      isActive: true
    };

    if (type) {
      query.type = type;
    }

    const providers = await UpstreamProvider.find(query);
    const results = [];

    for (const provider of providers) {
      const health = await this.healthCheck(provider._id.toString());
      results.push(health);
    }

    return results;
  }

  /**
   * 获取最佳 provider (成功率最高)
   *
   * @param {string} type - Provider 类型
   * @returns {string} Provider ID
   */
  static async getBestProvider(type) {
    const providers = await UpstreamProvider.find({
      type,
      isActive: true,
      status: 'active'
    });

    if (providers.length === 0) {
      throw new Error(`No available providers for type: ${type}`);
    }

    // 根据成功率排序
    const sorted = providers.sort((a, b) => {
      const aSuccessRate = a.stats?.totalRequests > 0
        ? (a.stats.successRequests || 0) / a.stats.totalRequests
        : 0.5; // 默认50%

      const bSuccessRate = b.stats?.totalRequests > 0
        ? (b.stats.successRequests || 0) / b.stats.totalRequests
        : 0.5;

      return bSuccessRate - aSuccessRate; // 降序
    });

    const best = sorted[0];
    console.log(`[最佳Provider] ${best.name} (成功率: ${(best.stats?.successRequests || 0) / (best.stats?.totalRequests || 1) * 100}%)`);

    return best._id.toString();
  }

  /**
   * 获取统计信息
   */
  static async getStatistics() {
    const providers = await UpstreamProvider.find({ isActive: true });

    const stats = {
      total: providers.length,
      byType: {},
      byStatus: {},
      totalRequests: 0,
      totalCost: 0,
      avgResponseTime: 0
    };

    for (const provider of providers) {
      // 按类型统计
      stats.byType[provider.type] = (stats.byType[provider.type] || 0) + 1;

      // 按状态统计
      stats.byStatus[provider.status] = (stats.byStatus[provider.status] || 0) + 1;

      // 累计统计
      if (provider.stats) {
        stats.totalRequests += provider.stats.totalRequests || 0;
        stats.totalCost += provider.stats.totalCost || 0;

        if (provider.stats.avgResponseTime) {
          stats.avgResponseTime += provider.stats.avgResponseTime;
        }
      }
    }

    // 平均响应时间
    if (providers.length > 0) {
      stats.avgResponseTime = stats.avgResponseTime / providers.length;
    }

    return stats;
  }
}
