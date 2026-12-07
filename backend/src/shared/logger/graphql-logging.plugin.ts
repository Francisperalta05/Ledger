import { ApolloServerPlugin, GraphQLRequestListener } from '@apollo/server';
import { Plugin } from '@nestjs/apollo';
import { Logger } from '@nestjs/common';

// Un log por operación: nombre, duración y códigos de error. Sin variables (pueden traer contraseñas).
@Plugin()
export class GraphqlLoggingPlugin implements ApolloServerPlugin {
  private readonly logger = new Logger('GraphQL');

  requestDidStart(): Promise<GraphQLRequestListener<Record<string, unknown>>> {
    const startedAt = Date.now();
    const logger = this.logger;
    return Promise.resolve({
      willSendResponse({ operationName, errors }) {
        const errorCodes = errors?.map((error) => error.extensions?.code ?? 'UNKNOWN');
        logger.log({
          message: `${operationName ?? 'anonymous'} ${Date.now() - startedAt}ms`,
          operation: operationName ?? 'anonymous',
          durationMs: Date.now() - startedAt,
          ...(errorCodes?.length ? { errorCodes } : {}),
        });
        return Promise.resolve();
      },
    });
  }
}
