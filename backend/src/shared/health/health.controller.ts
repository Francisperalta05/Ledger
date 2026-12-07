import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import Redis from 'ioredis';
import { DataSource } from 'typeorm';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { Public } from '../security/public.decorator';
import { HealthResponse } from './health.response';

@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @Get()
  @ApiOkResponse({ type: HealthResponse, description: 'PostgreSQL y Redis responden' })
  @ApiServiceUnavailableResponse({ description: 'Alguna dependencia no responde' })
  async check(): Promise<HealthResponse> {
    const [database, redis] = await Promise.all([
      this.dataSource
        .query('SELECT 1')
        .then(() => 'up' as const)
        .catch(() => 'down' as const),
      this.redis
        .ping()
        .then(() => 'up' as const)
        .catch(() => 'down' as const),
    ]);
    const result: HealthResponse = {
      status: database === 'up' && redis === 'up' ? 'ok' : 'error',
      database,
      redis,
    };
    if (result.status !== 'ok') throw new ServiceUnavailableException(result);
    return result;
  }
}
