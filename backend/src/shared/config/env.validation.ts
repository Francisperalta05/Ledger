import Joi from 'joi';

export interface Env {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DB_HOST: string;
  DB_PORT: number;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_NAME: string;
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_DB: number;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CACHE_TTL_SECONDS: number;
  LOGIN_MAX_ATTEMPTS: number;
  LOGIN_WINDOW_SECONDS: number;
}

export const envValidationSchema = Joi.object<Env>({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(3000),
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().required(),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().port().required(),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().required(),
  CACHE_TTL_SECONDS: Joi.number().integer().positive().required(),
  LOGIN_MAX_ATTEMPTS: Joi.number().integer().positive().default(5),
  LOGIN_WINDOW_SECONDS: Joi.number().integer().positive().default(900),
});
