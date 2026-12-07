import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Env } from '../../../shared/config/env.validation';
import { REDIS_CLIENT } from '../../../shared/redis/redis.constants';
import { LoginAttemptLimiter } from '../application/auth.ports';
import { TooManyLoginAttemptsError } from '../domain/auth.errors';

@Injectable()
export class RedisLoginAttemptLimiter implements LoginAttemptLimiter {
  private readonly maxAttempts: number;
  private readonly windowSeconds: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService<Env, true>,
  ) {
    this.maxAttempts = config.get('LOGIN_MAX_ATTEMPTS', { infer: true });
    this.windowSeconds = config.get('LOGIN_WINDOW_SECONDS', { infer: true });
  }

  async assertAllowed(clientKey: string): Promise<void> {
    const attempts = Number(await this.redis.get(this.key(clientKey)));
    if (attempts >= this.maxAttempts) throw new TooManyLoginAttemptsError();
  }

  async registerFailure(clientKey: string): Promise<void> {
    const key = this.key(clientKey);
    const attempts = await this.redis.incr(key);
    if (attempts === 1) await this.redis.expire(key, this.windowSeconds);
  }

  async reset(clientKey: string): Promise<void> {
    await this.redis.del(this.key(clientKey));
  }

  private key(clientKey: string): string {
    return `login:failures:${clientKey}`;
  }
}
