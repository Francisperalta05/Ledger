import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Request } from 'express';
import { Env, envValidationSchema } from './shared/config/env.validation';
import { databaseOptions } from './shared/database/database.options';
import { formatGraphqlError, GraphqlExceptionFilter } from './shared/errors/graphql-errors';
import { depthLimitRule } from './shared/graphql/depth-limit.rule';
import { HealthController } from './shared/health/health.controller';
import { GraphqlLoggingPlugin } from './shared/logger/graphql-logging.plugin';
import { AccountsModule } from './modules/accounts/accounts.module';
import { AuthModule } from './modules/auth/auth.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { RedisModule } from './shared/redis/redis.module';

const MAX_QUERY_DEPTH = 8;

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...databaseOptions({
          DB_HOST: config.get('DB_HOST', { infer: true }),
          DB_PORT: config.get('DB_PORT', { infer: true }),
          DB_USER: config.get('DB_USER', { infer: true }),
          DB_PASSWORD: config.get('DB_PASSWORD', { infer: true }),
          DB_NAME: config.get('DB_NAME', { infer: true }),
        }),
        autoLoadEntities: true,
      }),
    }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        autoSchemaFile: true,
        sortSchema: true,
        path: '/graphql',
        playground: false,
        graphiql: config.get('NODE_ENV', { infer: true }) !== 'production',
        introspection: config.get('NODE_ENV', { infer: true }) !== 'production',
        includeStacktraceInErrorResponses: false,
        validationRules: [depthLimitRule(MAX_QUERY_DEPTH)],
        formatError: formatGraphqlError,
        context: ({ req }: { req: Request }) => ({ req }),
      }),
    }),
    RedisModule,
    AuthModule,
    AccountsModule,
    LedgerModule,
  ],
  controllers: [HealthController],
  providers: [
    GraphqlLoggingPlugin,
    { provide: APP_FILTER, useClass: GraphqlExceptionFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, transform: true }),
    },
  ],
})
export class AppModule {}
