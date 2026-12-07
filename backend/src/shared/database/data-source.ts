import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options';

// DataSource usado solo por la CLI de TypeORM (migration:run / migration:revert).
if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource(databaseOptions(process.env));
