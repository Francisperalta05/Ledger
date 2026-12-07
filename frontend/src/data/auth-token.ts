// Token de la sesión en memoria para el enlace de Apollo. El guardado en disco está en session-storage.ts.
let token: string | null = null;
let expiredListener: (() => void) | null = null;

export const getAuthToken = () => token;
export const setAuthToken = (next: string | null) => {
  token = next;
};

export function onSessionExpired(listener: () => void): () => void {
  expiredListener = listener;
  return () => {
    if (expiredListener === listener) expiredListener = null;
  };
}

export const notifySessionExpired = () => expiredListener?.();
