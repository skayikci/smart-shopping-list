// IndexedDB wrapper for Shopping List PWA
// Bu modül, tarayıcının IndexedDB API'sini basitleştirir

export interface ShoppingItem {
  id: string;
  name: string;
  completed: boolean;
  quantity: number;
  createdAt: number;
  updatedAt: number;
  syncStatus: 'synced' | 'pending' | 'conflict';
  version: number; // Conflict resolution için versiyon numarası
}

export interface SyncEvent {
  id: string;
  createdAt: number;
  success: boolean;
  synced: number;
  conflicts: number;
  errors: string[];
  isOnline: boolean;
  trigger: 'manual' | 'background';
}

const DB_NAME = 'ShoppingListDB';
const DB_VERSION = 2;
const STORE_NAME = 'items';
const SYNC_EVENTS_STORE = 'syncEvents';

let db: IDBDatabase | null = null;

export async function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      // Hot reload or stale connection: ensure required stores exist
      if (!db.objectStoreNames.contains(SYNC_EVENTS_STORE)) {
        db.close();
        db = null;
      } else {
        resolve(db);
        return;
      }
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('IndexedDB açılamadı'));
    };

    request.onsuccess = () => {
      db = request.result;
      db.onversionchange = () => {
        db?.close();
        db = null;
      };
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      
      // Object Store oluştur (SQL'deki tablo gibi)
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        // İndeksler oluştur
        store.createIndex('syncStatus', 'syncStatus', { unique: false });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!database.objectStoreNames.contains(SYNC_EVENTS_STORE)) {
        const syncStore = database.createObjectStore(SYNC_EVENTS_STORE, { keyPath: 'id' });
        syncStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

export async function getAllItems(): Promise<ShoppingItem[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const items = request.result.sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    request.onerror = () => reject(new Error('Veriler okunamadı'));
  });
}

export async function addItem(item: Omit<ShoppingItem, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'version'>): Promise<ShoppingItem> {
  const database = await initDB();
  const newItem: ShoppingItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    syncStatus: 'pending',
    version: 1,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(newItem);

    request.onsuccess = () => resolve(newItem);
    request.onerror = () => reject(new Error('Ürün eklenemedi'));
  });
}

export async function updateItem(item: ShoppingItem): Promise<ShoppingItem> {
  const database = await initDB();
  const updatedItem: ShoppingItem = {
    ...item,
    updatedAt: Date.now(),
    syncStatus: 'pending',
    version: item.version + 1,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(updatedItem);

    request.onsuccess = () => resolve(updatedItem);
    request.onerror = () => reject(new Error('Ürün güncellenemedi'));
  });
}

export async function deleteItem(id: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('Ürün silinemedi'));
  });
}

export async function getPendingItems(): Promise<ShoppingItem[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('syncStatus');
    const request = index.getAll('pending');

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Bekleyen veriler okunamadı'));
  });
}

export async function markAsSynced(id: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const item = getRequest.result;
      if (item) {
        item.syncStatus = 'synced';
        store.put(item);
      }
      resolve();
    };
    getRequest.onerror = () => reject(new Error('Senkronizasyon durumu güncellenemedi'));
  });
}

export async function markAsConflict(id: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const item = getRequest.result;
      if (item) {
        item.syncStatus = 'conflict';
        store.put(item);
      }
      resolve();
    };
    getRequest.onerror = () => reject(new Error('Conflict durumu güncellenemedi'));
  });
}

export async function resolveConflict(id: string, resolution: 'local' | 'remote', remoteItem?: ShoppingItem): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    if (resolution === 'local') {
      // Lokal veriyi koru, synced olarak işaretle
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const item = getRequest.result;
        if (item) {
          item.syncStatus = 'synced';
          item.version += 1;
          store.put(item);
        }
        resolve();
      };
    } else if (remoteItem) {
      // Remote veriyi kabul et
      remoteItem.syncStatus = 'synced';
      store.put(remoteItem);
      resolve();
    } else {
      reject(new Error('Remote çözüm için remote veri gerekli'));
    }
  });
}

export async function clearAllData(): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('Veriler silinemedi'));
  });
}

export async function addSyncEvent(
  event: Omit<SyncEvent, 'id' | 'createdAt'> & { createdAt?: number }
): Promise<SyncEvent> {
  const database = await initDB();
  const newEvent: SyncEvent = {
    ...event,
    id: crypto.randomUUID(),
    createdAt: event.createdAt ?? Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_EVENTS_STORE, 'readwrite');
    const store = transaction.objectStore(SYNC_EVENTS_STORE);
    const request = store.add(newEvent);

    request.onsuccess = () => resolve(newEvent);
    request.onerror = () => reject(new Error('Sync geçmişi kaydedilemedi'));
  });
}

export async function getSyncEvents(): Promise<SyncEvent[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_EVENTS_STORE, 'readonly');
    const store = transaction.objectStore(SYNC_EVENTS_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      const events = request.result.sort((a, b) => b.createdAt - a.createdAt);
      resolve(events);
    };
    request.onerror = () => reject(new Error('Sync geçmişi okunamadı'));
  });
}

export async function clearSyncEvents(): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_EVENTS_STORE, 'readwrite');
    const store = transaction.objectStore(SYNC_EVENTS_STORE);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('Sync geçmişi temizlenemedi'));
  });
}
