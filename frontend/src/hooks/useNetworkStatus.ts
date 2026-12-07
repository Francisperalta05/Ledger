import { useReactiveVar } from '@apollo/client/react';
import { useNetInfo } from '@react-native-community/netinfo';
import { lastSyncedAt } from '../data/sync-status';

/** Estado de la conexión. Mientras NetInfo no sabe (null), se asume que hay conexión. */
export function useNetworkStatus() {
  const { isConnected, isInternetReachable } = useNetInfo();
  const isOnline = isConnected !== false && isInternetReachable !== false;
  return { isOnline, lastSyncedAt: useReactiveVar(lastSyncedAt) };
}

/** Sin conexión las consultas leen solo de la caché, para mostrar los datos guardados. */
export function useOfflineAwareFetchPolicy() {
  return useNetworkStatus().isOnline ? ('cache-and-network' as const) : ('cache-only' as const);
}
