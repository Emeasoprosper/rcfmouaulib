// service-worker.js - OPTIMIZED VERSION FOR PWA WITH BADGE SUPPORT
const CACHE_VERSION = 'rcf-mouau-v7';
const CACHE_NAME = CACHE_VERSION + '-' + Date.now();

// Files to cache immediately on install
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/SignIn.html',
  '/registration.html',
  '/PastQuest.html',
  '/OtherBooks.html',
  '/Audios.html',
  '/videos.html',
  '/photos.html',
  '/IMG/LOGO.png',
  '/manifest.json'
];

// ===== INSTALL EVENT =====
self.addEventListener('install', (event) => {
  console.log('📦 Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('📥 Caching core assets');
        return cache.addAll(CORE_ASSETS);
      })
      .then(() => {
        console.log('✅ Core assets cached');
        return self.skipWaiting(); // Activate immediately
      })
      .catch(err => {
        console.error('❌ Cache failed:', err);
      })
  );
});

// ===== ACTIVATE EVENT =====
self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        // Delete old caches
        return Promise.all(
          cacheNames
            .filter(cacheName => {
              return cacheName.startsWith('rcf-mouau-') && cacheName !== CACHE_NAME;
            })
            .map(cacheName => {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('✅ Old caches cleaned');
        return self.clients.claim(); // Take control of all pages
      })
  );
});

// ===== FETCH EVENT - Network First, Cache Fallback =====
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // Skip non-GET requests
  if (request.method !== 'GET') return;
  
  // Skip cross-origin requests
  if (!request.url.startsWith(self.location.origin)) return;
  
  // Skip API calls
  if (request.url.includes('/api/') || request.url.includes('script.google.com')) {
    return;
  }
  
  event.respondWith(
    // Try network first
    fetch(request)
      .then(response => {
        // Check if valid response
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        
        // Clone response before caching
        const responseToCache = response.clone();
        
        // Cache the new response
        caches.open(CACHE_NAME).then(cache => {
          cache.put(request, responseToCache);
        });
        
        return response;
      })
      .catch(() => {
        // Network failed, try cache
        return caches.match(request)
          .then(cachedResponse => {
            if (cachedResponse) {
              console.log('📦 Serving from cache:', request.url);
              return cachedResponse;
            }
            
            // If navigation request failed and no cache, return offline page
            if (request.mode === 'navigate') {
              return caches.match('/index.html');
            }
            
            // Return error response
            return new Response(
              JSON.stringify({ error: 'Offline' }),
              {
                status: 503,
                statusText: 'Service Unavailable',
                headers: { 'Content-Type': 'application/json' }
              }
            );
          });
      })
  );
});

// ===== MESSAGE EVENT - Handle skip waiting =====
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    console.log('⏩ Skipping waiting...');
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    console.log('🗑️ Clearing all caches...');
    event.waitUntil(
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
      })
    );
  }
  
  // ✅ NEW: Handle badge updates from main thread
  if (event.data && event.data.type === 'UPDATE_BADGE') {
    const count = event.data.count || 0;
    updateBadge(count);
  }
});

// ===== PUSH NOTIFICATION EVENT =====
self.addEventListener('push', function(event) {
  console.log('📬 Push notification received');
  
  if (!event.data) return;
  
  const data = event.data.json();
  
  const options = {
    body: data.body || 'New update available',
    icon: data.icon || '/IMG/LOGO.png',
    badge: '/IMG/LOGO.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/',
      timestamp: Date.now(),
      articleId: data.articleId || null
    },
    actions: [
      {
        action: 'open',
        title: 'Open App'
      },
      {
        action: 'close',
        title: 'Close'
      }
    ],
    tag: data.tag || 'news-notification',
    requireInteraction: false
  };
  
  event.waitUntil(
    self.registration.showNotification(
      data.title || 'RCF MOUAU Library',
      options
    ).then(() => {
      // ✅ UPDATE BADGE COUNT
      return updateBadge(data.unreadCount || 1);
    })
  );
});

// ===== NOTIFICATION CLICK EVENT =====
self.addEventListener('notificationclick', function(event) {
  console.log('🔔 Notification clicked');
  
  event.notification.close();
  
  if (event.action === 'close') {
    return;
  }
  
  const urlToOpen = event.notification.data.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        // ✅ CLEAR BADGE WHEN USER OPENS APP
        clearBadge();
        
        // Check if app is already open
        for (const client of clientList) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open new window
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// ===== SYNC EVENT (for background sync) =====
self.addEventListener('sync', (event) => {
  console.log('🔄 Background sync triggered');
  
  if (event.tag === 'sync-data') {
    event.waitUntil(
      // Add your background sync logic here
      Promise.resolve()
    );
  }
});

// ===== ✅ BADGE HELPER FUNCTIONS =====
async function updateBadge(count) {
  try {
    if ('setAppBadge' in self.navigator) {
      if (count > 0) {
        await self.navigator.setAppBadge(count);
        console.log(`✅ Badge set to ${count}`);
      } else {
        await self.navigator.clearAppBadge();
        console.log('✅ Badge cleared');
      }
    }
  } catch (error) {
    console.error('❌ Error updating badge:', error);
  }
}

async function clearBadge() {
  try {
    if ('clearAppBadge' in self.navigator) {
      await self.navigator.clearAppBadge();
      console.log('✅ Badge cleared');
    }
  } catch (error) {
    console.error('❌ Error clearing badge:', error);
  }
}

console.log('✅ Service Worker with Badge API loaded successfully');