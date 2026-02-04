# PWA Nasıl Oluşturulur? - Adım Adım Rehber

Bu rehber, sıfırdan bir Progressive Web App (PWA) oluşturmayı öğretir. Smart Shopping List projesini referans alarak her adımı detaylı açıklıyoruz.

---

## İçindekiler

1. [PWA Nedir?](#1-pwa-nedir)
2. [Proje Kurulumu](#2-proje-kurulumu)
3. [Web App Manifest](#3-web-app-manifest)
4. [Service Worker](#4-service-worker)
5. [IndexedDB ile Offline Storage](#5-indexeddb-ile-offline-storage)
6. [Online/Offline Algılama](#6-onlineoffline-algılama)
7. [Sync Mekanizması](#7-sync-mekanizması)
8. [Conflict Resolution](#8-conflict-resolution)
9. [Deployment ve Test](#9-deployment-ve-test)

---

## 1. PWA Nedir?

Progressive Web App (PWA), web teknolojileri ile oluşturulan ancak native uygulama deneyimi sunan uygulamalardır.

### Temel Özellikler

| Özellik | Açıklama |
|---------|----------|
| **Offline Çalışma** | İnternet bağlantısı olmadan kullanılabilir |
| **Yüklenebilir** | Ana ekrana eklenebilir |
| **Push Notifications** | Bildirim gönderebilir |
| **Background Sync** | Arka planda veri senkronize edebilir |

### PWA'nın 3 Temel Bileşeni

```
┌─────────────────────────────────────────────────────┐
│                      PWA                             │
├─────────────────┬─────────────────┬─────────────────┤
│  Web App        │  Service        │  Offline        │
│  Manifest       │  Worker         │  Storage        │
│  (manifest.json)│  (sw.js)        │  (IndexedDB)    │
└─────────────────┴─────────────────┴─────────────────┘
```

---

## 2. Proje Kurulumu

### Next.js Projesi Oluşturma

```bash
npx create-next-app@latest my-pwa --typescript --tailwind --app
cd my-pwa
```

### Gerekli Paketler

```bash
npm install idb  # IndexedDB wrapper (opsiyonel ama önerilen)
```

### Dosya Yapısı

```
my-pwa/
├── app/
│   ├── layout.tsx          # Manifest ve meta taglar
│   ├── page.tsx            # Ana sayfa
│   └── globals.css
├── components/
│   └── ...                 # UI bileşenleri
├── hooks/
│   ├── use-pwa.ts          # PWA durumu hook'u
│   └── use-shopping-list.ts
├── lib/
│   ├── indexed-db.ts       # IndexedDB wrapper
│   └── sync-service.ts     # Senkronizasyon mantığı
└── public/
    ├── manifest.json       # Web App Manifest
    ├── sw.js               # Service Worker
    ├── icon-192.png
    └── icon-512.png
```

---

## 3. Web App Manifest

Manifest dosyası, uygulamanın nasıl yükleneceğini ve görüneceğini tanımlar.

### `/public/manifest.json`

```json
{
  "name": "Smart Shopping List",
  "short_name": "Shopping",
  "description": "Offline-first alışveriş listesi",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0f172a",
  "theme_color": "#22c55e",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

### Display Modları

| Mod | Açıklama |
|-----|----------|
| `fullscreen` | Tam ekran, durum çubuğu yok |
| `standalone` | Native app gibi, tarayıcı UI yok |
| `minimal-ui` | Minimal tarayıcı kontrolleri |
| `browser` | Normal tarayıcı penceresi |

### Layout'a Manifest Ekleme

```tsx
// app/layout.tsx
export const metadata: Metadata = {
  title: 'Smart Shopping List PWA',
  description: 'Offline-first alışveriş listesi',
  manifest: '/manifest.json',
  themeColor: '#22c55e',
};
```

---

## 4. Service Worker

Service Worker, tarayıcı ile network arasında proxy görevi görür.

### Service Worker Yaşam Döngüsü

```
┌──────────┐    ┌──────────┐    ┌──────────┐
│ Install  │───▶│ Activate │───▶│  Fetch   │
└──────────┘    └──────────┘    └──────────┘
     │               │               │
     ▼               ▼               ▼
  Cache           Temizlik      İstekleri
  dosyaları       (eski cache)   yakala
```

### `/public/sw.js`

```javascript
const CACHE_NAME = 'shopping-list-v1';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

// 1. INSTALL: Statik dosyaları cache'le
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  // Yeni SW'yi hemen aktifleştir
  self.skipWaiting();
});

// 2. ACTIVATE: Eski cache'leri temizle
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  // Tüm client'ları kontrol altına al
  self.clients.claim();
});

// 3. FETCH: İstekleri yakala
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Cache'de varsa cache'den, yoksa network'ten
      return cachedResponse || fetch(event.request);
    })
  );
});
```

### Caching Stratejileri

```
┌─────────────────────────────────────────────────────────────┐
│                    CACHING STRATEJİLERİ                     │
├─────────────────┬───────────────────────────────────────────┤
│ Cache First     │ Önce cache, yoksa network                 │
│                 │ ✓ Statik dosyalar, offline öncelikli      │
├─────────────────┼───────────────────────────────────────────┤
│ Network First   │ Önce network, hata olursa cache           │
│                 │ ✓ API istekleri, güncel veri önemli       │
├─────────────────┼───────────────────────────────────────────┤
│ Stale While     │ Cache'den hemen göster, arka planda       │
│ Revalidate      │ güncelle                                  │
│                 │ ✓ Hız + güncellik dengesi                 │
├─────────────────┼───────────────────────────────────────────┤
│ Cache Only      │ Sadece cache                              │
│                 │ ✓ Asla değişmeyen dosyalar                │
├─────────────────┼───────────────────────────────────────────┤
│ Network Only    │ Sadece network                            │
│                 │ ✓ Analitik, non-GET istekler              │
└─────────────────┴───────────────────────────────────────────┘
```

### Service Worker Kaydı

```typescript
// hooks/use-pwa.ts
useEffect(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('SW registered:', reg.scope))
      .catch((err) => console.error('SW failed:', err));
  }
}, []);
```

---

## 5. IndexedDB ile Offline Storage

IndexedDB, tarayıcıda büyük miktarda yapılandırılmış veri saklamak için kullanılır.

### IndexedDB vs Diğer Seçenekler

| Özellik | localStorage | sessionStorage | IndexedDB |
|---------|--------------|----------------|-----------|
| Kapasite | ~5MB | ~5MB | ~GB'larca |
| Veri Tipi | String | String | Her şey |
| Async | Hayır | Hayır | Evet |
| Index | Hayır | Hayır | Evet |
| Transaction | Hayır | Hayır | Evet |

### Temel IndexedDB Yapısı

```
┌─────────────────────────────────────────────────────┐
│                    IndexedDB                         │
├─────────────────────────────────────────────────────┤
│  Database: "shopping-list-db"                        │
│  ├── Object Store: "items"                          │
│  │   ├── keyPath: "id"                              │
│  │   ├── Index: "syncStatus"                        │
│  │   └── Index: "updatedAt"                         │
│  └── Object Store: "sync-queue"                     │
│      └── keyPath: "id"                              │
└─────────────────────────────────────────────────────┘
```

### `/lib/indexed-db.ts`

```typescript
import { openDB, DBSchema, IDBPDatabase } from 'idb';

// 1. Veritabanı şemasını tanımla
interface ShoppingListDB extends DBSchema {
  items: {
    key: string;
    value: ShoppingItem;
    indexes: {
      'by-sync-status': string;
      'by-updated': Date;
    };
  };
  'sync-queue': {
    key: string;
    value: SyncQueueItem;
  };
}

// 2. Veritabanını aç/oluştur
export async function getDB(): Promise<IDBPDatabase<ShoppingListDB>> {
  return openDB<ShoppingListDB>('shopping-list-db', 1, {
    upgrade(db) {
      // Items store
      const itemStore = db.createObjectStore('items', { keyPath: 'id' });
      itemStore.createIndex('by-sync-status', 'syncStatus');
      itemStore.createIndex('by-updated', 'updatedAt');
      
      // Sync queue store
      db.createObjectStore('sync-queue', { keyPath: 'id' });
    },
  });
}

// 3. CRUD Operasyonları
export async function addItem(item: ShoppingItem): Promise<void> {
  const db = await getDB();
  await db.put('items', item);
}

export async function getAllItems(): Promise<ShoppingItem[]> {
  const db = await getDB();
  return db.getAll('items');
}

export async function deleteItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('items', id);
}

export async function getPendingItems(): Promise<ShoppingItem[]> {
  const db = await getDB();
  return db.getAllFromIndex('items', 'by-sync-status', 'pending');
}
```

### idb Olmadan Native IndexedDB

```typescript
// Native IndexedDB API (daha verbose)
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('shopping-list-db', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.createObjectStore('items', { keyPath: 'id' });
    };
  });
}

async function addItem(item: ShoppingItem): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', 'readwrite');
    const store = tx.objectStore('items');
    const request = store.put(item);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}
```

---

## 6. Online/Offline Algılama

### Navigator API

```typescript
// hooks/use-pwa.ts
const [isOnline, setIsOnline] = useState(navigator.onLine);

useEffect(() => {
  const handleOnline = () => setIsOnline(true);
  const handleOffline = () => setIsOnline(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, []);
```

### Connection API (Detaylı Bilgi)

```typescript
// Bağlantı kalitesini öğren
interface NetworkInformation {
  effectiveType: '2g' | '3g' | '4g' | 'slow-2g';
  downlink: number;  // Mbps
  rtt: number;       // ms
  saveData: boolean;
}

const connection = (navigator as any).connection as NetworkInformation;

if (connection) {
  console.log('Bağlantı tipi:', connection.effectiveType);
  console.log('Tahmini hız:', connection.downlink, 'Mbps');
  
  connection.addEventListener('change', () => {
    console.log('Bağlantı değişti:', connection.effectiveType);
  });
}
```

---

## 7. Sync Mekanizması

### Optimistic UI Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                   OPTIMISTIC UI AKIŞI                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Kullanıcı işlem yapar                                   │
│         │                                                   │
│         ▼                                                   │
│  2. UI hemen güncellenir (optimistic)                       │
│         │                                                   │
│         ├──────────────────┐                                │
│         ▼                  ▼                                │
│  3a. IndexedDB'ye      3b. Server'a                         │
│      kaydet                gönder                           │
│      (pending)             (async)                          │
│                            │                                │
│                   ┌────────┴────────┐                       │
│                   ▼                 ▼                       │
│              Başarılı           Başarısız                   │
│                   │                 │                       │
│                   ▼                 ▼                       │
│           Status: synced    Status: pending                 │
│                             (retry later)                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### `/lib/sync-service.ts`

```typescript
export async function syncWithServer(): Promise<SyncResult> {
  const pendingItems = await getPendingItems();
  
  if (pendingItems.length === 0) {
    return { success: true, synced: 0, conflicts: 0 };
  }
  
  const results = await Promise.allSettled(
    pendingItems.map(async (item) => {
      // Server'a gönder
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      
      if (!response.ok) {
        throw new Error('Sync failed');
      }
      
      const serverItem = await response.json();
      
      // Version kontrolü
      if (serverItem.version > item.localVersion) {
        return { status: 'conflict', item: serverItem };
      }
      
      // Başarılı sync
      await updateItem({ ...item, syncStatus: 'synced' });
      return { status: 'synced', item };
    })
  );
  
  return processResults(results);
}
```

### Background Sync API

```javascript
// Service Worker'da
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-shopping-list') {
    event.waitUntil(syncShoppingList());
  }
});

// Client'ta sync kaydet
async function requestBackgroundSync() {
  const registration = await navigator.serviceWorker.ready;
  await registration.sync.register('sync-shopping-list');
}
```

---

## 8. Conflict Resolution

### Conflict Nedir?

```
┌─────────────────────────────────────────────────────────────┐
│                    CONFLICT SENARYOSU                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  t0: Item {name: "Süt", version: 1}                         │
│         │                                                   │
│    ┌────┴────┐                                              │
│    ▼         ▼                                              │
│  Client    Server                                           │
│    │         │                                              │
│  t1: Offline │                                              │
│    │         │                                              │
│  t2: Edit    │   t2: Başka client edit                      │
│    "Süt 2L"  │      "Organik Süt"                           │
│    │         │         │                                    │
│    ▼         │         ▼                                    │
│  Local:      │      Server:                                 │
│  version 1   │      version 2                               │
│    │         │                                              │
│  t3: Online ─┼─────────┤                                    │
│    │         │         │                                    │
│    ▼         ▼         │                                    │
│  CONFLICT! Local v1 < Server v2                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Conflict Resolution Stratejileri

```
┌─────────────────┬───────────────────────────────────────────┐
│ Strateji        │ Açıklama                                  │
├─────────────────┼───────────────────────────────────────────┤
│ Last Write Wins │ En son timestamp kazanır                  │
│ (LWW)           │ ✓ Basit, ✗ Veri kaybı riski              │
├─────────────────┼───────────────────────────────────────────┤
│ Server Wins     │ Her zaman server versiyonu                │
│                 │ ✓ Tutarlı, ✗ Kullanıcı değişiklikleri    │
│                 │   kaybolabilir                            │
├─────────────────┼───────────────────────────────────────────┤
│ Client Wins     │ Her zaman client versiyonu                │
│                 │ ✓ Kullanıcı dostu, ✗ Server verisi       │
│                 │   ezilir                                  │
├─────────────────┼───────────────────────────────────────────┤
│ Manual Merge    │ Kullanıcıya sor                           │
│                 │ ✓ Veri kaybı yok, ✗ UX karmaşık          │
├─────────────────┼───────────────────────────────────────────┤
│ Auto Merge      │ Field bazlı otomatik birleştir            │
│ (CRDT)          │ ✓ Akıllı, ✗ Karmaşık implementasyon      │
└─────────────────┴───────────────────────────────────────────┘
```

### Veri Modeli

```typescript
interface ShoppingItem {
  id: string;
  name: string;
  quantity: number;
  purchased: boolean;
  
  // Sync metadata
  syncStatus: 'synced' | 'pending' | 'conflict';
  version: number;        // Server versiyonu
  localVersion: number;   // Local değişiklik sayacı
  serverVersion: number;  // Bilinen son server versiyonu
  
  // Conflict için server değeri
  serverName?: string;
  serverQuantity?: number;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Conflict Detection

```typescript
async function detectConflict(
  localItem: ShoppingItem,
  serverItem: ShoppingItem
): Promise<boolean> {
  // Server versiyonu bizim bildiğimizden yüksekse conflict var
  return serverItem.version > localItem.serverVersion;
}
```

### Conflict Resolution UI

```tsx
function ConflictResolver({ item, onResolve }) {
  return (
    <div className="conflict-dialog">
      <h3>Conflict Detected!</h3>
      
      <div className="versions">
        <div className="local">
          <h4>Your Version</h4>
          <p>{item.name} x{item.quantity}</p>
        </div>
        
        <div className="server">
          <h4>Server Version</h4>
          <p>{item.serverName} x{item.serverQuantity}</p>
        </div>
      </div>
      
      <div className="actions">
        <button onClick={() => onResolve('local')}>
          Keep Mine
        </button>
        <button onClick={() => onResolve('server')}>
          Use Server
        </button>
        <button onClick={() => onResolve('merge')}>
          Merge Both
        </button>
      </div>
    </div>
  );
}
```

---

## 9. Deployment ve Test

### PWA Checklist

- [ ] HTTPS üzerinde serve edilmeli
- [ ] Valid manifest.json
- [ ] Service Worker registered
- [ ] Offline çalışıyor
- [ ] 192x192 ve 512x512 ikonlar
- [ ] Responsive tasarım

### Lighthouse ile Test

1. Chrome DevTools > Lighthouse
2. "Progressive Web App" kategorisini seç
3. Analizi başlat
4. Rapordan eksikleri düzelt

### Chrome DevTools ile Debug

```
Application Tab:
├── Manifest          → Manifest kontrolü
├── Service Workers   → SW durumu, update
├── Storage
│   ├── IndexedDB     → Veritabanı içeriği
│   ├── Cache Storage → Cached dosyalar
│   └── Clear storage → Test için temizle
└── Background Sync   → Pending syncs
```

### Offline Test

1. DevTools > Network > "Offline" checkbox
2. Veya: Application > Service Workers > "Offline"
3. Sayfayı yenile, offline çalışmalı

### Deploy Platformları

| Platform | Özellikler |
|----------|------------|
| Netlify | Otomatik HTTPS, form handling |
| Firebase Hosting | Google CDN, analytics |
| Cloudflare Pages | Unlimited bandwidth |

---

## Kaynaklar

- [web.dev/progressive-web-apps](https://web.dev/progressive-web-apps/)
- [MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [MDN: IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Workbox (Google)](https://developer.chrome.com/docs/workbox/)
- [idb Library](https://github.com/jakearchibald/idb)

---

## Sonraki Adımlar

1. **Push Notifications** - Web Push API ile bildirimler
2. **Periodic Background Sync** - Periyodik arka plan senkronizasyonu
3. **Web Share API** - Native paylaşım menüsü
4. **File System Access** - Dosya sistemi erişimi
5. **CRDT** - Conflict-free Replicated Data Types

---

*Bu rehber Smart Shopping List PWA projesi için hazırlanmıştır.*
