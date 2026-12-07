import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';
import { ErrorCode } from '../domain/domain.error';

const notANumber = () =>
  new GraphQLError('El monto debe ser un número en centavos.', {
    extensions: { code: ErrorCode.VALIDATION_ERROR },
  });

/**
 * Monto en centavos. Acepta cualquier número para que las reglas de negocio
 * (entero, positivo) se validen en el dominio y respondan INVALID_AMOUNT.
 */
export const CentsScalar = new GraphQLScalarType<number, number>({
  name: 'Cents',
  description: 'Monto en centavos (entero). Ejemplo: 1250000 = RD$ 12,500.00',
  serialize: (value) => Number(value),
  parseValue: (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw notANumber();
    return value;
  },
  parseLiteral: (ast) => {
    if (ast.kind !== Kind.INT && ast.kind !== Kind.FLOAT) throw notANumber();
    return Number(ast.value);
  },
});
