import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { CachePort } from '../cache/cache.port';
import { Env } from '../config/env.validation';
import { REDIS_CLIENT } from './redis.constants';

/**
 * Caché sobre Redis. Si Redis falla, se registra el error y la lectura sigue contra PostgreSQL:
 * la caché acelera, pero nunca bloquea la operación.
 */
@Injectable()
export class RedisCache implements CachePort {
  private readonly logger = new Logger(RedisCache.name);
  private readonly defaultTtl: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService<Env, true>,
  ) {
    this.defaultTtl = config.get('CACHE_TTL_SECONDS', { infer: true });
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (error) {
      this.logger.warn(`Fallo al leer la caché (${key}): ${(error as Error).message}`);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = this.defaultTtl): Promise<void> {
    try {
      await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (error) {
      this.logger.warn(`Fallo al escribir la caché (${key}): ${(error as Error).message}`);
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    try {
      await this.redis.del(...keys);
    } catch (error) {
      this.logger.warn(`Fallo al invalidar la caché: ${(error as Error).message}`);
    }
  }
}
