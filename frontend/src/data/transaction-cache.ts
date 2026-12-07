import { ApolloCache } from '@apollo/client';
import { Transaction } from '../domain/types';

// Tras cada crédito o débito actualiza el saldo en caché y descarta movimientos y resúmenes.
export function invalidateAfterTransaction(cache: ApolloCache, transaction: Transaction): void {
  cache.modify({
    id: cache.identify({ __typename: 'Account', id: transaction.accountId }),
    fields: { balance: () => transaction.balanceAfter },
  });
  cache.evict({ id: 'ROOT_QUERY', fieldName: 'transactions' });
  cache.evict({
    id: cache.identify({ __typename: 'AccountSummary', accountId: transaction.accountId }),
  });
  cache.evict({ id: 'ROOT_QUERY', fieldName: 'accountSummary' });
  cache.gc();
}
