import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { toAppError } from '../data/error-mapper';
import { ACCOUNT, ACCOUNT_SUMMARY, CREATE_ACCOUNT, MY_ACCOUNTS } from '../data/graphql/operations';
import { AppError } from '../domain/errors';
import { Account, AccountType, Currency } from '../domain/types';
import { useOfflineAwareFetchPolicy } from './useNetworkStatus';

// Estado común de las consultas. Si el servidor no responde se siguen mostrando los últimos datos.
function queryState<T>(data: T | undefined, loading: boolean, error: unknown) {
  return {
    data,
    loading: loading && data === undefined,
    /** Error solo si no hay datos que mostrar (con caché se siguen mostrando). */
    error: error && data === undefined ? toAppError(error) : null,
  };
}

export function useAccounts() {
  const fetchPolicy = useOfflineAwareFetchPolicy();
  const { data, previousData, loading, error, refetch } = useQuery(MY_ACCOUNTS, { fetchPolicy });
  const state = queryState((data ?? previousData)?.myAccounts, loading, error);
  return { accounts: state.data, loading: state.loading, error: state.error, refetch };
}

export function useAccount(id: string) {
  const fetchPolicy = useOfflineAwareFetchPolicy();
  const { data, previousData, loading, error, refetch } = useQuery(ACCOUNT, {
    variables: { id },
    fetchPolicy,
  });
  const state = queryState((data ?? previousData)?.account, loading, error);
  return { account: state.data, loading: state.loading, error: state.error, refetch };
}

export function useAccountSummary(accountId: string) {
  const fetchPolicy = useOfflineAwareFetchPolicy();
  const { data, previousData, loading, error, refetch } = useQuery(ACCOUNT_SUMMARY, {
    variables: { accountId },
    fetchPolicy,
  });
  const state = queryState((data ?? previousData)?.accountSummary, loading, error);
  return { summary: state.data, loading: state.loading, error: state.error, refetch };
}

export function useCreateAccount() {
  const [mutate, { loading }] = useMutation(CREATE_ACCOUNT, {
    update(cache, { data }) {
      if (!data) return;
      cache.updateQuery({ query: MY_ACCOUNTS }, (existing) =>
        existing ? { myAccounts: [...existing.myAccounts, data.createAccount] } : existing,
      );
    },
  });
  const [error, setError] = useState<AppError | null>(null);

  const createAccount = async (input: {
    name: string;
    type: AccountType;
    currency: Currency;
  }): Promise<Account | null> => {
    setError(null);
    try {
      const { data } = await mutate({
        variables: { input: { ...input, name: input.name.trim() } },
      });
      return data?.createAccount ?? null;
    } catch (e) {
      setError(toAppError(e));
      return null;
    }
  };

  return { createAccount, loading, error, resetError: () => setError(null) };
}
