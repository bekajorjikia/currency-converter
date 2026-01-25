import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Redis cache service implementing cache-aside pattern
 * Handles connection, caching, and expiration of exchange rates
 */
@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private redisClient: Redis;
  private readonly ttlSeconds: number;
  private readonly cacheKeyPrefix = 'rates:';
  private isConnected = false;

  constructor(private readonly configService: ConfigService) {
    const redisConfig = this.configService.get<{ host: string; port: number }>(
      'redis'
    );
    const cacheConfig = this.configService.get<{ ratesTtlSeconds: number }>(
      'cache'
    );

    if (!redisConfig) {
      throw new Error('Redis configuration is missing');
    }

    this.ttlSeconds = cacheConfig?.ratesTtlSeconds || 300;

    this.redisClient = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        this.logger.warn(
          `Redis connection retry attempt ${times}, delay: ${delay}ms`
        );
        return delay;
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
    });

    this.redisClient.on('error', (error) => {
      this.isConnected = false;
      this.logger.error('Redis connection error:', error);
    });

    this.redisClient.on('connect', () => {
      this.logger.log('Redis client connecting...');
      this.isConnected = false; // Not ready yet, just connecting
    });

    this.redisClient.on('ready', () => {
      this.isConnected = true;
      this.logger.log('Redis client ready');
    });

    this.redisClient.on('close', () => {
      this.isConnected = false;
      this.logger.warn('Redis connection closed');
    });
  }

  async onModuleInit() {
    try {
      await this.redisClient.connect();
      this.isConnected = true;
      this.logger.log('Redis cache service initialized');
    } catch (error) {
      this.isConnected = false;
      this.logger.error('Failed to connect to Redis:', error);
      // Don't throw - allow app to start without cache (graceful degradation)
    }
  }

  async onModuleDestroy() {
    if (this.redisClient) {
      try {
        await this.redisClient.quit();
        this.isConnected = false;
        this.logger.log('Redis connection closed');
      } catch (error) {
        this.logger.warn('Error closing Redis connection:', error);
        this.isConnected = false;
        // Force disconnect if quit fails
        this.redisClient.disconnect();
      }
    }
  }

  /**
   * Get cached data by key
   * Returns null if key doesn't exist or cache is unavailable
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isConnected || !this.redisClient) {
      return null;
    }

    try {
      const fullKey = this.getFullKey(key);
      const cached = await this.redisClient.get(fullKey);

      if (!cached) {
        return null;
      }

      try {
        return JSON.parse(cached) as T;
      } catch (parseError) {
        this.logger.warn(
          `Failed to parse cached data for key ${key}:`,
          parseError
        );
        // Delete corrupted cache entry
        await this.delete(key).catch(() => {
          // Ignore delete errors
        });
        return null;
      }
    } catch (error) {
      this.logger.warn(`Cache get error for key ${key}:`, error);
      // Graceful degradation: return null on cache errors
      return null;
    }
  }

  /**
   * Set data in cache with TTL
   * Silently fails if cache is unavailable (graceful degradation)
   */
  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (!this.isConnected || !this.redisClient) {
      return;
    }

    try {
      const fullKey = this.getFullKey(key);
      const serialized = JSON.stringify(value);
      const ttl = ttlSeconds ?? this.ttlSeconds;

      await this.redisClient.setex(fullKey, ttl, serialized);
      this.logger.debug(`Cached data for key: ${key} with TTL: ${ttl}s`);
    } catch (error) {
      this.logger.warn(`Cache set error for key ${key}:`, error);
      // Graceful degradation: don't throw, just log
    }
  }

  /**
   * Delete cached data by key
   */
  async delete(key: string): Promise<void> {
    if (!this.isConnected || !this.redisClient) {
      return;
    }

    try {
      const fullKey = this.getFullKey(key);
      await this.redisClient.del(fullKey);
      this.logger.debug(`Deleted cache key: ${key}`);
    } catch (error) {
      this.logger.warn(`Cache delete error for key ${key}:`, error);
    }
  }

  /**
   * Check if cache is available
   */
  async isAvailable(): Promise<boolean> {
    if (!this.isConnected || !this.redisClient) {
      return false;
    }

    try {
      const result = await this.redisClient.ping();
      const isAvailable = result === 'PONG';
      // Update connection status based on ping result
      this.isConnected = isAvailable;
      return isAvailable;
    } catch {
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Get full cache key with prefix
   */
  private getFullKey(key: string): string {
    return `${this.cacheKeyPrefix}${key}`;
  }
}
