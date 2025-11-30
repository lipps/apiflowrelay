import redisService from './redisService.js';

export class CacheService {
  async get(key) {
    return await redisService.get(key);
  }

  async set(key, data, expireTime = 3600) {
    return await redisService.set(key, data, expireTime);
  }

  async getOrSet(key, fetchFunction, expireTime = 3600) {
    let data = await this.get(key);

    if (!data) {
      data = await fetchFunction();
      await this.set(key, data, expireTime);
    }

    return data;
  }

  async invalidate(key) {
    return await redisService.del(key);
  }

  async invalidatePattern(pattern) {
    return await redisService.flush(pattern);
  }

  generateKey(prefix, ...parts) {
    return `${prefix}:${parts.join(':')}`;
  }
}

export default new CacheService();
