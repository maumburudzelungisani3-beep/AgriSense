import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface AgriSenseDB extends DBSchema {
  sync_queue: {
    key: string;
    value: {
      clientUuid: string;
      tableName: string;
      operationType: 'INSERT' | 'UPDATE' | 'DELETE';
      recordPayload: any;
      timestamp: string;
      farmId: string;
    };
  };
  offline_cache: {
    key: string;
    value: {
      key: string;
      data: any;
      updatedAt: string;
    };
  };
}

const DB_NAME = 'agrisense_offline_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AgriSenseDB>> | null = null;

export const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<AgriSenseDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'clientUuid' });
        }
        if (!db.objectStoreNames.contains('offline_cache')) {
          db.createObjectStore('offline_cache', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
};

export const queueOfflineAction = async (
  tableName: string,
  operationType: 'INSERT' | 'UPDATE' | 'DELETE',
  recordPayload: any,
  farmId: string
): Promise<string> => {
  const db = await getDB();
  const clientUuid = 'offline_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  await db.put('sync_queue', {
    clientUuid,
    tableName,
    operationType,
    recordPayload,
    timestamp: new Date().toISOString(),
    farmId
  });
  return clientUuid;
};

export const getPendingSyncQueue = async () => {
  const db = await getDB();
  return await db.getAll('sync_queue');
};

export const removeSyncQueueItem = async (clientUuid: string) => {
  const db = await getDB();
  await db.delete('sync_queue', clientUuid);
};

export const cacheOfflineData = async (key: string, data: any) => {
  const db = await getDB();
  await db.put('offline_cache', {
    key,
    data,
    updatedAt: new Date().toISOString()
  });
};

export const getCachedOfflineData = async (key: string) => {
  const db = await getDB();
  const cached = await db.get('offline_cache', key);
  return cached ? cached.data : null;
};

export const clearOfflineCache = async () => {
  try {
    const db = await getDB();
    await db.clear('offline_cache');
  } catch {
    // Ignore IndexedDB cleanup errors in private browsing
  }
};
