import Redis from 'ioredis';

/**
 * 幂等性缓存 - 终极修复版本
 *
 * 修复边缘情况:
 * 1. ✅ 使用 Redis 避免内存泄漏
 * 2. ✅ 持久化避免重启丢失
 * 3. ✅ 多实例共享缓存
 * 4. ✅ LRU 降级方案
 */

class IdempotencyCache {
  constructor() {
    this.redis = null;
    this.localCache = null;
    this.isRedisAvailable = false;
    this.cacheType = 'none';

    this.initialize();
  }

  async initialize() {
    // 尝试连接 Redis
    if (process.env.REDIS_HOST && process.env.REDIS_PORT) {
      try {
        this.redis = new Redis({
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT),
          password: process.env.REDIS_PASSWORD,
          retryStrategy: (times) => {
            if (times > 3) {
              console.warn('[IdempotencyCache] Redis 连接失败,降级到 LRU 缓存');
              return null; // 停止重试
            }
            return Math.min(times * 100, 3000);
          }
        });

        await this.redis.ping();
        this.isRedisAvailable = true;
        this.cacheType = 'redis';
        console.log('[IdempotencyCache] ✅ 使用 Redis 缓存');
      } catch (error) {
        console.warn('[IdempotencyCache] Redis 不可用,降级到 LRU 缓存', error.message);
        this.initializeLRU();
      }
    } else {
      console.warn('[IdempotencyCache] 未配置 Redis,使用 LRU 缓存');
      this.initializeLRU();
    }
  }

  /**
   * 初始化 LRU 缓存 (降级方案)
   */
  initializeLRU() {
    this.localCache = new LRUCache({
      max: 10000,  // 最多 10000 条记录
      ttl: 24 * 60 * 60 * 1000,  // 24 小时
      updateAgeOnGet: false,
      allowStale: false
    });
    this.cacheType = 'lru';
    console.log('[IdempotencyCache] ✅ 使用 LRU 缓存 (内存限制 10000 条)');
  }

  /**
   * 检查是否已处理
   *
   * @param {string} key - 幂等性键
   * @returns {Promise<boolean>}
   */
  async has(key) {
    if (this.isRedisAvailable) {
      try {
        const exists = await this.redis.exists(key);
        return exists === 1;
      } catch (error) {
        console.error('[IdempotencyCache] Redis 查询失败,降级到 LRU', error);
        // Redis 失败,降级到 LRU
        this.isRedisAvailable = false;
        if (!this.localCache) {
          this.initializeLRU();
        }
        return this.localCache.has(key);
      }
    } else if (this.localCache) {
      return this.localCache.has(key);
    }
    return false;
  }

  /**
   * 标记为已处理
   *
   * @param {string} key - 幂等性键
   * @param {number} ttl - 过期时间 (秒)
   * @returns {Promise<void>}
   */
  async set(key, ttl = 86400) {
    if (this.isRedisAvailable) {
      try {
        await this.redis.setex(key, ttl, 'processed');
      } catch (error) {
        console.error('[IdempotencyCache] Redis 写入失败,降级到 LRU', error);
        this.isRedisAvailable = false;
        if (!this.localCache) {
          this.initializeLRU();
        }
        this.localCache.set(key, true, { ttl: ttl * 1000 });
      }
    } else if (this.localCache) {
      this.localCache.set(key, true, { ttl: ttl * 1000 });
    }
  }

  /**
   * 删除记录 (用于测试或手动清理)
   *
   * @param {string} key - 幂等性键
   */
  async delete(key) {
    if (this.isRedisAvailable) {
      await this.redis.del(key);
    } else if (this.localCache) {
      this.localCache.delete(key);
    }
  }

  /**
   * 批量检查 (用于审计)
   *
   * @param {string[]} keys - 幂等性键数组
   * @returns {Promise<Map<string, boolean>>}
   */
  async batchHas(keys) {
    const results = new Map();

    if (this.isRedisAvailable) {
      try {
        const pipeline = this.redis.pipeline();
        keys.forEach(key => pipeline.exists(key));
        const responses = await pipeline.exec();

        keys.forEach((key, index) => {
          results.set(key, responses[index][1] === 1);
        });
      } catch (error) {
        console.error('[IdempotencyCache] Redis 批量查询失败', error);
        // 降级到逐个查询
        for (const key of keys) {
          results.set(key, await this.has(key));
        }
      }
    } else if (this.localCache) {
      keys.forEach(key => {
        results.set(key, this.localCache.has(key));
      });
    }

    return results;
  }

  /**
   * 获取缓存统计
   */
  getStats() {
    if (this.isRedisAvailable) {
      return {
        type: 'redis',
        available: true,
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT
      };
    } else if (this.localCache) {
      return {
        type: 'lru',
        available: true,
        size: this.localCache.size,
        max: this.localCache.max,
        calculatedSize: this.localCache.calculatedSize
      };
    }
    return {
      type: 'none',
      available: false
    };
  }

  /**
   * 清空缓存 (谨慎使用!)
   */
  async clear() {
    if (this.isRedisAvailable) {
      // 只删除特定前缀的键,避免影响其他业务
      const keys = await this.redis.keys('idempotency:*');
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } else if (this.localCache) {
      this.localCache.clear();
    }
    console.log('[IdempotencyCache] 缓存已清空');
  }

  /**
   * 关闭连接
   */
  async close() {
    if (this.redis) {
      await this.redis.quit();
    }
    if (this.localCache) {
      this.localCache.clear();
    }
  }
}

/**
 * LRU 缓存实现 (简化版)
 */
class LRUCache {
  constructor({ max, ttl, updateAgeOnGet = true, allowStale = false }) {
    this.max = max;
    this.ttl = ttl;
    this.updateAgeOnGet = updateAgeOnGet;
    this.allowStale = allowStale;
    this.cache = new Map();
    this.calculatedSize = 0;
  }

  has(key) {
    if (!this.cache.has(key)) {
      return false;
    }

    const item = this.cache.get(key);
    const now = Date.now();

    // 检查是否过期
    if (item.expiry && now > item.expiry) {
      this.cache.delete(key);
      this.calculatedSize--;
      return false;
    }

    if (this.updateAgeOnGet) {
      // 更新访问时间 (LRU)
      this.cache.delete(key);
      this.cache.set(key, item);
    }

    return true;
  }

  get(key) {
    if (!this.has(key)) {
      return undefined;
    }
    return this.cache.get(key).value;
  }

  set(key, value, options = {}) {
    const ttl = options.ttl || this.ttl;
    const expiry = ttl ? Date.now() + ttl : null;

    // 如果已存在,先删除
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else {
      this.calculatedSize++;
    }

    // 检查是否超过最大容量
    if (this.calculatedSize >= this.max) {
      // 删除最老的条目 (Map 的第一个元素)
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
      this.calculatedSize--;
      console.log(`[LRUCache] 达到容量上限 ${this.max}, 淘汰最老条目: ${firstKey}`);
    }

    this.cache.set(key, { value, expiry });
  }

  delete(key) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
      this.calculatedSize--;
      return true;
    }
    return false;
  }

  clear() {
    this.cache.clear();
    this.calculatedSize = 0;
  }

  get size() {
    return this.cache.size;
  }

  /**
   * 清理过期条目
   */
  cleanup() {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, item] of this.cache.entries()) {
      if (item.expiry && now > item.expiry) {
        this.cache.delete(key);
        this.calculatedSize--;
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`[LRUCache] 清理了 ${cleaned} 个过期条目`);
    }
  }
}

// 单例模式
const idempotencyCache = new IdempotencyCache();

// 定期清理 LRU 缓存中的过期条目
setInterval(() => {
  if (idempotencyCache.localCache) {
    idempotencyCache.localCache.cleanup();
  }
}, 60 * 60 * 1000); // 每小时清理一次

export default idempotencyCache;
