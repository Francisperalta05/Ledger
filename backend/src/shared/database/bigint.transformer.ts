import { ValueTransformer } from 'typeorm';

// Postgres devuelve bigint como texto; los montos se usan como number (seguros hasta 2^53 - 1).
export const bigintTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
