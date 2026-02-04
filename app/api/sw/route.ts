const SW_CODE = `
const CACHE_NAME = 'shopping-list-v1';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
];

// ==========================================
// SERVICE WORKER LIFECYCLE EVENTS
// ==========================================

// 1. INSTALL: İlk kurulum - Cache'i hazırla
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker...');
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  
  // Beklemeden aktif ol
  self.skipWaiting();
});

// 2. ACTIVATE: Eski cache'leri temizle
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  
  // Tüm client'ları hemen kontrol et
  self.clients.claim();
});

// 3. FETCH: Network isteklerini yakala
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // API istekleri için Network-First stratejisi
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request));
    return;
  }
  
  // Statik dosyalar için Cache-First stratejisi
  event.respondWith(cacheFirst(request));
});

// ==========================================
// CACHING STRATEGIES
// ==========================================

// Cache-First: Önce cache'e bak, yoksa network'e git
async function cacheFirst(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    console.log('[SW] Cache hit:', request.url);
    return cachedResponse;
  }
  
  console.log('[SW] Cache miss, fetching:', request.url);
  
  try {
    const networkResponse = await fetch(request);
    
    // Başarılı yanıtları cache'le
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Fetch failed, returning offline page');
    // Offline fallback
    return new Response(
      '<html><body><h1>Offline</h1><p>Cihazınız çevrimdışı.</p></body></html>',
      { headers: { 'Content-Type': 'text/html' } }
    );
  }
}

// Network-First: Önce network'e git, başarısız olursa cache'e bak
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    
    // Başarılı yanıtları cache'le
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Network failed, checking cache:', request.url);
    
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Offline durumunda error response
    return new Response(
      JSON.stringify({ error: 'Offline', message: 'Cihaz çevrimdışı' }),
      { 
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

// ==========================================
// BACKGROUND SYNC (Conflict Resolution için)
// ==========================================

self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'sync-shopping-list') {
    event.waitUntil(syncShoppingList());
  }
});

async function syncShoppingList() {
  // Bu fonksiyon IndexedDB'den pending değişiklikleri alıp
  // server'a gönderir. Demo için sadece log yapıyoruz.
  console.log('[SW] Syncing shopping list in background...');
  
  // Gerçek implementasyonda:
  // 1. IndexedDB'den pending items al
  // 2. Server'a POST et
  // 3. Conflict varsa handle et
  // 4. Sonuçları IndexedDB'ye yaz
}

// ==========================================
// PUSH NOTIFICATIONS (Opsiyonel)
// ==========================================

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  
  const options = {
    body: data.body || 'Alışveriş listenizde güncelleme var!',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/'
    }
  };
  
  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Smart Shopping List',
      options
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});

console.log('[SW] Service Worker loaded');
`;

export async function GET() {
  return new Response(SW_CODE, {
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'no-cache',
    },
  });
}
