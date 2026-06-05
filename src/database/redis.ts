import Redis from 'ioredis';
import { config } from '../config';

/**
 * Redis connection manager
 */
export class RedisConnection {
  private static instance: RedisConnection;
  private client: Redis | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): RedisConnection {
    if (!RedisConnection.instance) {
      RedisConnection.instance = new RedisConnection();
    }
    return RedisConnection.instance;
  }

  /**
   * Connect to Redis
   */
  async connect(): Promise<void> {
    if (this.client?.status === 'ready') {
      console.log('✅ Redis already connected');
      return;
    }

    try {
      console.log(`🔗 Connecting to Redis at ${config.redis.host}:${config.redis.port}...`);

      const options: Redis.RedisOptions = {
        host: config.redis.host,
        port: config.redis.port,
        db: config.redis.db,
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: false,
      };

      if (config.redis.password) {
        options.password = config.redis.password;
      }

      this.client = new Redis(options);

      // Event handlers
      this.client.on('connect', () => {
        console.log('🔌 Redis client connecting...');
      });

      this.client.on('ready', () => {
        console.log('✅ Redis connected successfully');
      });

      this.client.on('error', (error) => {
        console.error('❌ Redis connection error:', error);
      });

      this.client.on('close', () => {
        console.log('⚠️ Redis connection closed');
      });

      this.client.on('reconnecting', () => {
        console.log('🔄 Redis reconnecting...');
      });

      process.on('SIGINT', this.disconnect.bind(this));
      process.on('SIGTERM', this.disconnect.bind(this));

    } catch (error) {
      console.error('❌ Failed to connect to Redis:', error);
      throw error;
    }
  }

  /**
   * Disconnect from Redis
   */
  async disconnect(): Promise<void> {
    if (!this.client) {
      return;
    }

    try {
      await this.client.quit();
      console.log('✅ Redis disconnected successfully');
    } catch (error) {
      console.error('❌ Error disconnecting from Redis:', error);
    } finally {
      this.client = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.client?.status === 'ready';
  }

  /**
   * Get Redis client
   */
  getClient(): Redis | null {
    return this.client;
  }

  /**
   * Set key-value with optional expiration
   */
  async set(
    key: string,
    value: string | number | Buffer,
    expireInSeconds?: number
  ): Promise<string> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    if (expireInSeconds) {
      return this.client.setex(key, expireInSeconds, value);
    } else {
      return this.client.set(key, value);
    }
  }

  /**
   * Get value by key
   */
  async get(key: string): Promise<string | null> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    return this.client.get(key);
  }

  /**
   * Delete key
   */
  async del(key: string): Promise<number> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    return this.client.del(key);
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    const result = await this.client.exists(key);
    return result === 1;
  }

  /**
   * Set key with NX (only if not exists) flag
   */
  async setnx(key: string, value: string, expireInSeconds?: number): Promise<boolean> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    const result = await this.client.setnx(key, value);
    
    if (result && expireInSeconds) {
      await this.client.expire(key, expireInSeconds);
    }

    return result === 1;
  }

  /**
   * Increment key value
   */
  async incr(key: string): Promise<number> {
    if (!this.client) {
      throw new Error('Redis client not connected');
    }

    return this.client.incr(key);
  }
}

/**
 * Singleton Redis connection instance
 */
export const redisConnection = RedisConnection.getInstance();