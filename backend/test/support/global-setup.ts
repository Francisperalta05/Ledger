import { DataSource } from 'typeorm';
import { databaseOptions } from '../../src/shared/database/database.options';
import { applyTestEnv } from './test-env';

export default async function globalSetup(): Promise<void> {
  applyTestEnv();
  const dataSource = new DataSource(databaseOptions(process.env));
  await dataSource.initialize();
  await dataSource.query('DROP SCHEMA public CASCADE');
  await dataSource.query('CREATE SCHEMA public');
  await dataSource.runMigrations();
  await dataSource.destroy();
}
