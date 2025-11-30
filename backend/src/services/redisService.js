import redis from 'redis';

class RedisService {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      this.client = redis.createClient({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        retry_strategy: (options) => {
          if (options.error && options.error.code === 'ECONNREFUSED') {
            return new Error('Redis服务器拒绝连接');
          }
          if (options.total_retry_time > 1000 * 60 * 60) {
            return new Error('重试时间超时');
          }
          if (options.attempt > 10) {
            return undefined;
          }
          return Math.min(options.attempt * 100, 3000);
        }
      });

      this.client.on('error', (err) => {
        console.error('Redis错误:', err);
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('Redis连接成功');
        this.isConnected = true;
      });

      await this.client.connect();
    } catch (error) {
      console.error('Redis连接失败:', error.message);
      this.isConnected = false;
    }
  }

  async get(key) {
    if (!this.isConnected) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Redis GET错误:', error);
      return null;
    }
  }

  async set(key, value, expireTime = 3600) {
    if (!this.isConnected) return false;
    try {
      await this.client.setEx(key, expireTime, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Redis SET错误:', error);
      return false;
    }
  }

  async del(key) {
    if (!this.isConnected) return false;
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Redis DEL错误:', error);
      return false;
    }
  }

  async exists(key) {
    if (!this.isConnected) return false;
    try {
      const exists = await this.client.exists(key);
      return exists === 1;
    } catch (error) {
      console.error('Redis EXISTS错误:', error);
      return false;
    }
  }

  async flush(pattern) {
    if (!this.isConnected) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
    } catch (error) {
      console.error('Redis FLUSH错误:', error);
    }
  }

  disconnect() {
    if (this.client) {
      this.client.disconnect();
    }
  }
}

export default new RedisService();
