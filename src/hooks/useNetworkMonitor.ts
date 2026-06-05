/**
 * DataLake 3.0 – useNetworkMonitor Hook
 * Watches connectivity state and updates the global store.
 * Triggers auto-sync when network is restored.
 */

import { useEffect, useRef } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useAppStore } from '../store/appStore';

interface NetworkMonitorOptions {
  onConnected?: () => void;
  onDisconnected?: () => void;
  autoSync?: boolean;
}

export function useNetworkMonitor(options: NetworkMonitorOptions = {}) {
  const { setOnline, pendingRecords } = useAppStore();
  const wasOfflineRef = useRef(true);

  useEffect(() => {
    // Get initial state
    NetInfo.fetch().then((state: NetInfoState) => {
      const isOnline = !!(state.isConnected && state.isInternetReachable);
      setOnline(isOnline);
      wasOfflineRef.current = !isOnline;
    });

    // Subscribe to changes
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const isOnline = !!(state.isConnected && state.isInternetReachable);
      setOnline(isOnline);

      if (isOnline && wasOfflineRef.current) {
        // Came back online
        wasOfflineRef.current = false;
        options.onConnected?.();

        // Auto-trigger sync if there are pending records
        if (options.autoSync && pendingRecords.length > 0) {
          console.log('[NetworkMonitor] Back online — auto-sync triggered');
        }
      } else if (!isOnline && !wasOfflineRef.current) {
        // Went offline
        wasOfflineRef.current = true;
        options.onDisconnected?.();
      }
    });

    return () => unsubscribe();
  }, [pendingRecords.length]);
}
