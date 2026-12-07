import { DataSourceOptions } from 'typeorm';
import { InitialSchema1764950400000 } from './migrations/1764950400000-InitialSchema';

type DbEnv = {
  DB_HOST?: string;
  DB_PORT?: string | number;
  DB_USER?: string;
  DB_PASSWORD?: string;
  DB_NAME?: string;
};

// Opciones compartidas por la app, la CLI de migraciones y las pruebas. synchronize siempre apagado.
export function databaseOptions(env: DbEnv): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST,
    port: Number(env.DB_PORT),
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    synchronize: false,
    migrationsRun: false,
    migrations: [InitialSchema1764950400000],
  };
}
