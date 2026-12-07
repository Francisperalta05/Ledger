import { NetworkStatus, TypedDocumentNode } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { useRef, useState } from 'react';
import { toAppError } from '../data/error-mapper';
import {
  CREDIT_ACCOUNT,
  DEBIT_ACCOUNT,
  TransactionInput,
  TRANSACTIONS,
} from '../data/graphql/operations';
import { invalidateAfterTransaction } from '../data/transaction-cache';
import { endOfDay, startOfDay } from '../domain/dates';
import { AppError } from '../domain/errors';
import { Transaction, TransactionFilter, TransactionType } from '../domain/types';
import { useOfflineAwareFetchPolicy } from './useNetworkStatus';

export const PAGE_SIZE = 20;
export const RECENT_SIZE = 5;

const toVariablesFilter = (filter: TransactionFilter) => ({
  type: filter.type,
  from: filter.from ? startOfDay(filter.from).toISOString() : undefined,
  to: filter.to ? endOfDay(filter.to).toISOString() : undefined,
});

export function useTransactions(
  accountId: string,
  filter: TransactionFilter = {},
  pageSize = PAGE_SIZE,
) {
  const fetchPolicy = useOfflineAwareFetchPolicy();
  const { data, error, networkStatus, refetch, fetchMore } = useQuery(TRANSACTIONS, {
    variables: {
      accountId,
      filter: toVariablesFilter(filter),
      page: { limit: pageSize, offset: 0 },
    },
    fetchPolicy,
    notifyOnNetworkStatusChange: true,
  });
  const page = data?.transactions;
  const loadingMore = networkStatus === NetworkStatus.fetchMore;

  const loadMore = () => {
    if (!page?.hasNextPage || loadingMore) return;
    void fetchMore({ variables: { page: { limit: pageSize, offset: page.items.length } } });
  };

  return {
    transactions: page?.items,
    total: page?.total ?? 0,
    hasNextPage: page?.hasNextPage ?? false,
    loading: !page && networkStatus !== NetworkStatus.error && !error,
    loadingMore,
    error: error && !page ? toAppError(error) : null,
    loadMore,
    refetch,
  };
}

const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Registra un movimiento. La clave de idempotencia se mantiene mientras el mismo intento se
 * reintenta (por ejemplo, tras un corte de red) y se renueva después de un resultado.
 */
type PostTransactionDocument = TypedDocumentNode<
  Record<string, Transaction>,
  { input: TransactionInput }
>;

const DOCUMENTS: Record<TransactionType, PostTransactionDocument> = {
  credit: CREDIT_ACCOUNT,
  debit: DEBIT_ACCOUNT,
};

/** La respuesta trae un único campo (creditAccount o debitAccount) con el movimiento. */
const transactionOf = (data?: Record<string, Transaction> | null) =>
  data ? Object.values(data)[0] : undefined;

function usePostTransaction(type: TransactionType, accountId: string) {
  const [mutate, { loading }] = useMutation(DOCUMENTS[type]);
  const [error, setError] = useState<AppError | null>(null);
  const key = useRef(newIdempotencyKey());

  const submit = async (amount: number, description?: string): Promise<Transaction | null> => {
    setError(null);
    try {
      const { data } = await mutate({
        variables: {
          input: {
            accountId,
            amount,
            description: description?.trim() || null,
            idempotencyKey: key.current,
          },
        },
        update(cache, result) {
          const transaction = transactionOf(result.data);
          if (transaction) invalidateAfterTransaction(cache, transaction);
        },
      });
      key.current = newIdempotencyKey();
      return transactionOf(data) ?? null;
    } catch (e) {
      const appErr = toAppError(e);
      // Un rechazo de negocio es definitivo; un fallo de red se reintenta con la misma clave.
      if (appErr.code !== 'NETWORK_ERROR') key.current = newIdempotencyKey();
      setError(appErr);
      return null;
    }
  };

  return { submit, loading, error, resetError: () => setError(null) };
}

export const useCredit = (accountId: string) => usePostTransaction('credit', accountId);

export const useDebit = (accountId: string) => usePostTransaction('debit', accountId);
