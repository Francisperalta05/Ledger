import { utilities, WinstonModuleOptions } from 'nest-winston';
import { format, transports } from 'winston';

export function winstonOptions(nodeEnv = process.env.NODE_ENV): WinstonModuleOptions {
  const isProduction = nodeEnv === 'production';
  return {
    level: isProduction ? 'info' : 'debug',
    silent: nodeEnv === 'test',
    transports: [
      new transports.Console({
        format: isProduction
          ? format.combine(format.timestamp(), format.errors({ stack: true }), format.json())
          : format.combine(
              format.timestamp(),
              utilities.format.nestLike('Ledger', { colors: true, prettyPrint: true }),
            ),
      }),
    ],
  };
}
