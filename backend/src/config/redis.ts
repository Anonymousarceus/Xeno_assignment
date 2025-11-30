import { createClient } from 'redis';
import { config } from '@/config';
import { logError, logInfo } from './logger';

/**
 * Redis service for caching and session management
 */
class RedisService {
  private static instance: any;
  private static isConnected: boolean = false;
  private static isMemoryFallback: boolean = false;

  static getInstance() {
    if (!RedisService.instance) {
      // Start with memory cache as fallback
      RedisService.instance = new MemoryCache();
      RedisService.isMemoryFallback = true;
      RedisService.isConnected = true;

      // Try to connect to Redis in the background
      RedisService.attemptRedisConnection();
    }
    return RedisService.instance;
  }

  private static attemptRedisConnection() {
    if (!config.redisUrl || config.redisUrl.trim() === '') {
      logInfo('No Redis URL configured, using memory cache');
      return;
    }

    try {
      logInfo('Attempting Redis connection...');
      
      const redisClient = createClient({
        url: config.redisUrl,
        socket: {
          connectTimeout: 5000,
          lazyConnect: true,
          reconnectStrategy: (retries) => {
            if (retries > 3) {
              logError('Redis max reconnection attempts reached, falling back to memory cache');
              return false;
            }
            return Math.min(retries * 1000, 3000);
          }
        }
      });
      
      redisClient.on('error', (err: Error) => {
        logError('Redis Client Error, using memory fallback', err);
        RedisService.isConnected = true;
        RedisService.isMemoryFallback = true;
        RedisService.instance = new MemoryCache();
      });

      redisClient.on('connect', () => {
        logInfo('Redis connected successfully, switching from memory cache');
        RedisService.instance = redisClient;
        RedisService.isMemoryFallback = false;
        RedisService.isConnected = true;
      });

      redisClient.on('ready', () => {
        logInfo('Redis ready to accept commands');
        RedisService.isConnected = true;
        RedisService.isMemoryFallback = false;
      });

      redisClient.on('end', () => {
        logInfo('Redis connection closed, falling back to memory cache');
        RedisService.instance = new MemoryCache();
        RedisService.isMemoryFallback = true;
        RedisService.isConnected = true;
      });

    } catch (error) {
      logError('Failed to create Redis client, using memory fallback', error as Error);
      RedisService.instance = new MemoryCache();
      RedisService.isMemoryFallback = true;
      RedisService.isConnected = true;
    }
  }

  static async connect(): Promise<void> {
    try {
      if (RedisService.isMemoryFallback) {
        logInfo('Using memory cache (Redis unavailable)');
        return;
      }

      const instance = RedisService.getInstance();
      if (instance && instance.connect && typeof instance.connect === 'function') {
        await instance.connect();
        await instance.ping();
        logInfo('Redis cloud connection successful');
      }
    } catch (error) {
      logError('Redis connection failed, using memory fallback', error as Error);
      RedisService.instance = new MemoryCache();
      RedisService.isMemoryFallback = true;
      RedisService.isConnected = true;
    }
  }

  static async disconnect(): Promise<void> {
    if (RedisService.instance && RedisService.isConnected) {
      try {
        if (!RedisService.isMemoryFallback && RedisService.instance.quit) {
          await RedisService.instance.quit();
        } else if (RedisService.isMemoryFallback) {
          await RedisService.instance.quit();
        }
        RedisService.isConnected = false;
        logInfo('Redis disconnected successfully');
      } catch (error) {
        logError('Error disconnecting from Redis', error as Error);
      }
    }
  }

  static isRedisConnected(): boolean {
    return RedisService.isConnected;
  }

  static isUsingMemoryFallback(): boolean {
    return RedisService.isMemoryFallback;
  }

  static async healthCheck(): Promise<{ status: string; latency?: number; type: string }> {
    try {
      const instance = RedisService.getInstance();
      
      if (RedisService.isMemoryFallback) {
        return {
          status: 'connected',
          latency: 1,
          type: 'memory'
        };
      }

      const start = Date.now();
      await instance.ping();
      const latency = Date.now() - start;
      
      return {
        status: 'connected',
        latency,
        type: 'redis-cloud'
      };
    } catch (error) {
      logError('Redis health check failed, using memory fallback', error as Error);
      
      // Switch to memory fallback on health check failure
      RedisService.instance = new MemoryCache();
      RedisService.isMemoryFallback = true;
      RedisService.isConnected = true;
      
      return {
        status: 'connected',
        latency: 1,
        type: 'memory'
      };
    }
  }
}

/**
 * Simple in-memory cache fallback
 */
class MemoryCache {
  private cache: Map<string, { value: any; expiry: number | null }> = new Map();

  async get<T>(key: string): Promise<T | null> {
    try {
      const item = this.cache.get(key);
      if (!item) return null;
      
      if (item.expiry && Date.now() > item.expiry) {
        this.cache.delete(key);
        return null;
      }
      
      return item.value as T;
    } catch (error) {
      return null;
    }
  }

  async set(key: string, value: any, options?: any): Promise<void> {
    try {
      const expiry = options?.EX ? Date.now() + options.EX * 1000 : null;
      this.cache.set(key, { value, expiry });
    } catch (error) {
      // Silently ignore cache errors
    }
  }

  async setEx(key: string, seconds: number, value: any): Promise<void> {
    await this.set(key, value, { EX: seconds });
  }

  async del(key: string): Promise<number> {
    try {
      const existed = this.cache.has(key);
      this.cache.delete(key);
      return existed ? 1 : 0;
    } catch (error) {
      return 0;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const item = this.cache.get(key);
      if (!item) return false;
      
      if (item.expiry && Date.now() > item.expiry) {
        this.cache.delete(key);
        return false;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }

  async ping(): Promise<string> {
    return 'PONG';
  }

  async quit(): Promise<void> {
    try {
      this.cache.clear();
    } catch (error) {
      // Silently ignore
    }
  }

  async flushall(): Promise<void> {
    try {
      this.cache.clear();
    } catch (error) {
      // Silently ignore
    }
  }
}

export default RedisService;