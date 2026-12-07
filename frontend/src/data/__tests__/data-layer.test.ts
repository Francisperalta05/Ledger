import { CombinedGraphQLErrors } from '@apollo/client';
import { account, transaction } from '../../test-utils/render';
import { createCache } from '../apollo-client';
import { toAppError } from '../error-mapper';
import { ACCOUNT, TRANSACTIONS } from '../graphql/operations';
import { invalidateAfterTransaction } from '../transaction-cache';

describe('toAppError', () => {
  it('lee extensions.code de los errores GraphQL', () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: 'x', extensions: { code: 'INSUFFICIENT_FUNDS' } }],
    });
    expect(toAppError(error).code).toBe('INSUFFICIENT_FUNDS');
  });

  it('trata cualquier otro fallo como error de red', () => {
    expect(toAppError(new TypeError('Network request failed')).code).toBe('NETWORK_ERROR');
  });
});

describe('caché de Apollo', () => {
  const variables = (offset: number) => ({
    accountId: account().id,
    filter: {},
    page: { limit: 2, offset },
  });

  it('"Cargar más" agrega la página siguiente a la ya cargada', () => {
    const cache = createCache();
    const page = (ids: string[], hasNextPage: boolean) => ({
      transactions: {
        __typename: 'TransactionPage',
        total: 3,
        hasNextPage,
        items: ids.map((id) => transaction({ id })),
      },
    });

    cache.writeQuery({
      query: TRANSACTIONS,
      variables: variables(0),
      data: page(['t1', 't2'], true),
    });
    cache.writeQuery({ query: TRANSACTIONS, variables: variables(2), data: page(['t3'], false) });

    const result = cache.readQuery({ query: TRANSACTIONS, variables: variables(0) });
    expect(result?.transactions.items.map((t) => t.id)).toEqual(['t1', 't2', 't3']);
    expect(result?.transactions.hasNextPage).toBe(false);
  });

  it('tras un movimiento actualiza el saldo y descarta los movimientos guardados', () => {
    const cache = createCache();
    cache.writeQuery({
      query: ACCOUNT,
      variables: { id: account().id },
      data: { account: account() },
    });
    cache.writeQuery({
      query: TRANSACTIONS,
      variables: variables(0),
      data: {
        transactions: { total: 1, hasNextPage: false, items: [transaction()] },
      },
    });

    invalidateAfterTransaction(cache, transaction({ id: 'nuevo', balanceAfter: 123 }));

    expect(
      cache.readQuery({ query: ACCOUNT, variables: { id: account().id } })?.account.balance,
    ).toBe(123);
    expect(cache.readQuery({ query: TRANSACTIONS, variables: variables(0) })).toBeNull();
  });
});
