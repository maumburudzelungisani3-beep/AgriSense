import React, { createContext, useContext, useState, useEffect } from 'react';
import { getPendingSyncQueue, removeSyncQueueItem } from '../utils/indexedDB';
import api from '../api/client';
import { useFarm } from './FarmContext';

interface OfflineContextType {
  isOnline: boolean;
  pendingSyncCount: number;
  syncNow: () => Promise<void>;
  isSyncing: boolean;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

export const OfflineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const { currentFarm } = useFarm();

  const checkPendingQueue = async () => {
    try {
      const items = await getPendingSyncQueue();
      setPendingSyncCount(items.length);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    checkPendingQueue();
    const interval = setInterval(checkPendingQueue, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [currentFarm]);

  const syncNow = async () => {
    if (!navigator.onLine || !currentFarm) return;
    try {
      setIsSyncing(true);
      const items = await getPendingSyncQueue();
      if (items.length === 0) {
        setIsSyncing(false);
        return;
      }

      const res = await api.post('/sync/offline', {
        farm_id: currentFarm.id,
        items
      });

      if (res.data?.success) {
        // Clear processed items
        for (const item of items) {
          await removeSyncQueueItem(item.clientUuid);
        }
        await checkPendingQueue();
      }
    } catch (err) {
      console.warn('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <OfflineContext.Provider value={{ isOnline, pendingSyncCount, syncNow, isSyncing }}>
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const context = useContext(OfflineContext);
  if (!context) throw new Error('useOffline must be used within an OfflineProvider');
  return context;
};
