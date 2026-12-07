import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  HttpException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { GqlContextType } from '@nestjs/graphql';
import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { DomainError, ErrorCode } from '../domain/domain.error';

const KNOWN_CODES = new Set<string>(Object.values(ErrorCode));

const GRAPHQL_INPUT_CODES = new Set([
  'GRAPHQL_PARSE_FAILED',
  'GRAPHQL_VALIDATION_FAILED',
  'BAD_USER_INPUT',
]);

const INTERNAL_MESSAGE = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

// Traduce errores a GraphQL con códigos estables: el filtro cubre los de resolvers y
// formatGraphqlError los que ocurren antes de llegar a uno.
@Catch()
export class GraphqlExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('GraphQL');

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType<GqlContextType>() !== 'graphql') {
      return super.catch(exception, host);
    }
    return this.toGraphqlError(exception);
  }

  private toGraphqlError(exception: unknown): GraphQLError {
    if (exception instanceof GraphQLError) return exception;
    if (exception instanceof DomainError) {
      return new GraphQLError(exception.message, { extensions: { code: exception.code } });
    }
    if (exception instanceof UnauthorizedException) {
      return new GraphQLError('Tu sesión no es válida o expiró.', {
        extensions: { code: ErrorCode.UNAUTHENTICATED },
      });
    }
    if (exception instanceof BadRequestException) {
      return new GraphQLError(validationMessage(exception), {
        extensions: { code: ErrorCode.VALIDATION_ERROR },
      });
    }
    if (exception instanceof HttpException && exception.getStatus() < 500) {
      return new GraphQLError(exception.message, {
        extensions: { code: ErrorCode.VALIDATION_ERROR },
      });
    }
    this.logger.error(
      (exception as Error)?.message ?? String(exception),
      (exception as Error)?.stack,
    );
    return new GraphQLError(INTERNAL_MESSAGE, {
      extensions: { code: ErrorCode.INTERNAL_SERVER_ERROR },
    });
  }
}

function validationMessage(exception: BadRequestException): string {
  const response = exception.getResponse();
  if (typeof response === 'object' && response !== null && 'message' in response) {
    const { message } = response as { message: string | string[] };
    return Array.isArray(message) ? message.join(' ') : message;
  }
  return exception.message;
}

export function formatGraphqlError(formatted: GraphQLFormattedError): GraphQLFormattedError {
  const rawCode = formatted.extensions?.code;
  const code = typeof rawCode === 'string' ? rawCode : undefined;
  let finalCode: string;
  let message = formatted.message;

  if (code && KNOWN_CODES.has(code)) {
    finalCode = code;
  } else if (code && GRAPHQL_INPUT_CODES.has(code)) {
    finalCode = ErrorCode.VALIDATION_ERROR;
  } else {
    finalCode = ErrorCode.INTERNAL_SERVER_ERROR;
    message = INTERNAL_MESSAGE;
  }

  return {
    message,
    locations: formatted.locations,
    path: formatted.path,
    extensions: { code: finalCode },
  };
}
