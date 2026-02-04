// Sync Service - Simulated backend sync
// Bu modül, backend senkronizasyonunu simüle eder

import { type ShoppingItem, getPendingItems, markAsSynced, markAsConflict } from './indexed-db';

// Simüle edilmiş "server" verisi (gerçek uygulamada bu backend'de olur)
let serverData: Map<string, ShoppingItem & { serverVersion: number; forceError?: boolean }> = new Map();

export interface SyncResult {
  success: boolean;
  synced: number;
  conflicts: number;
  errors: string[];
}

// Simüle edilmiş network gecikmesi
function simulateNetworkDelay(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
}

// Online durumu kontrol et
export function isOnline(): boolean {
  return navigator.onLine;
}

// Tüm pending verileri senkronize et
export async function syncPendingItems(): Promise<SyncResult> {
  const result: SyncResult = {
    success: true,
    synced: 0,
    conflicts: 0,
    errors: [],
  };

  if (!isOnline()) {
    result.success = false;
    result.errors.push('Çevrimdışı - senkronizasyon yapılamıyor');
    return result;
  }

  try {
    await simulateNetworkDelay();
    const pendingItems = await getPendingItems();

    for (const item of pendingItems) {
      try {
        const serverItem = serverData.get(item.id);

        if (serverItem) {
          if (serverItem.forceError) {
            serverItem.forceError = false;
            serverData.set(item.id, serverItem);
            throw new Error('Simulated server error');
          }

          const serverNewer = serverItem.serverVersion > item.version;
          const sameVersionDifferentData =
            serverItem.serverVersion === item.version &&
            (
              serverItem.name !== item.name ||
              serverItem.quantity !== item.quantity ||
              serverItem.completed !== item.completed
            );

          // Conflict kontrolü: Server daha yeni veya aynı versiyonda farklı veri var
          if (serverNewer || sameVersionDifferentData) {
            await markAsConflict(item.id);
            result.conflicts++;
            continue;
          }
        }

        // Senkronize et (server'a gönder simülasyonu)
        serverData.set(item.id, {
          ...item,
          serverVersion: item.version,
          syncStatus: 'synced',
        });
        
        await markAsSynced(item.id);
        result.synced++;
      } catch (error) {
        result.errors.push(`${item.name} senkronize edilemedi`);
      }
    }
  } catch (error) {
    result.success = false;
    result.errors.push('Senkronizasyon hatası');
  }

  return result;
}

// Conflict simülasyonu için: Server'da veriyi değiştir
export function simulateServerChange(itemId: string, newName: string): void {
  const item = serverData.get(itemId);
  if (item) {
    serverData.set(itemId, {
      ...item,
      name: newName,
      serverVersion: item.serverVersion + 1,
      updatedAt: Date.now(),
    });
  }
}

// Hata simülasyonu için: Server'da bir kere hata döndür
export function simulateServerError(itemId: string): void {
  const item = serverData.get(itemId);
  if (item) {
    serverData.set(itemId, {
      ...item,
      forceError: true,
      serverVersion: item.serverVersion + 1,
      updatedAt: Date.now(),
    });
  }
}

// Server verisini getir (conflict resolution için)
export function getServerItem(itemId: string): (ShoppingItem & { serverVersion: number }) | undefined {
  return serverData.get(itemId);
}

// Server verisini temizle
export function clearServerData(): void {
  serverData.clear();
}

// Background sync kaydet (Service Worker ile kullanılır)
export async function registerBackgroundSync(): Promise<boolean> {
  if ('serviceWorker' in navigator && 'sync' in ServiceWorkerRegistration.prototype) {
    try {
      const registration = await navigator.serviceWorker.ready;
      // @ts-ignore - sync API bazı tarayıcılarda mevcut değil
      await registration.sync.register('sync-shopping-list');
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
