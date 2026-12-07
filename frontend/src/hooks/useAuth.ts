import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { toAppError } from '../data/error-mapper';
import { LOGIN, REGISTER } from '../data/graphql/operations';
import { AppError, LOGIN_ERROR_MESSAGES } from '../domain/errors';
import { useSession } from './useSession';

interface Credentials {
  email: string;
  password: string;
}

export function useLogin() {
  const { signIn } = useSession();
  const [mutate, { loading }] = useMutation(LOGIN);
  const [error, setError] = useState<AppError | null>(null);

  const login = async (input: Credentials): Promise<boolean> => {
    setError(null);
    try {
      const { data } = await mutate({
        variables: { input: { ...input, email: input.email.trim() } },
      });
      if (!data) return false;
      await signIn({ token: data.login.accessToken, email: data.login.user.email });
      return true;
    } catch (e) {
      setError(toAppError(e, LOGIN_ERROR_MESSAGES));
      return false;
    }
  };

  return { login, loading, error, resetError: () => setError(null) };
}

export function useRegister() {
  const { signIn } = useSession();
  const [mutate, { loading }] = useMutation(REGISTER);
  const [error, setError] = useState<AppError | null>(null);

  const register = async (input: Credentials): Promise<boolean> => {
    setError(null);
    try {
      const { data } = await mutate({
        variables: { input: { ...input, email: input.email.trim() } },
      });
      if (!data) return false;
      await signIn({ token: data.register.accessToken, email: data.register.user.email });
      return true;
    } catch (e) {
      setError(toAppError(e));
      return false;
    }
  };

  return { register, loading, error };
}
