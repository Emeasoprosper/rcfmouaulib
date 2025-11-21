// service-worker.js
// Place this file in your ROOT directory (same level as index.html)
const CACHE_NAME = 'rcf-mouau-library-v4'; // Changed version number
const urlsToCache = [
  '/',
  '/index.html',
  '/SignIn.html',
  '/PastQuest.html',
  '/OtherBooks.html',
  '/photos.html',
  '/videos.html',
  '/Audios.html',
  'styles/main.css',
  'IMG/LOGO.png',
  'IMG/icon-192.png',  // ← ADD THIS
  'IMG/icon-512.png',  // ← ADD THIS
  'IMG/PASTQuestions.png',
  'IMG/OTHERBOOKS.png',
  'IMG/PHOTOS.png',
  'IMG/VIDEOS.png',
  'IMG/AUDIO.png'
];

// Rest of your service worker code stays the same...

// Install - cache files
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Caching files...');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('✅ Installation complete');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Installation failed:', error);
      })
  );
});

// Activate - clean old caches
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker: Activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cache) => {
            if (cache !== CACHE_NAME) {
              console.log('🗑️ Deleting old cache:', cache);
              return caches.delete(cache);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Activation complete');
        return self.clients.claim();
      })
  );
});

// Fetch - Network first, fallback to cache
self.addEventListener('fetch', (event) => {
  try {
    const requestUrl = new URL(event.request.url);

    // Only handle same-origin requests in the service worker. Let cross-origin
    // requests (CDNs, analytics, fonts) go directly to network to avoid
    // returning an 'Offline' text response for missing external assets.
    if (requestUrl.origin !== self.location.origin) {
      return event.respondWith(fetch(event.request));
    }

    // Network-first for same-origin requests, fallback to cache.
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Cache successful responses for offline use
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;
            // For navigation requests, return cached index.html if available
            if (event.request.mode === 'navigate') return caches.match('/index.html');
            // If nothing found, return a generic Response with Service Unavailable
            return new Response('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
          });
        })
    );
  } catch (err) {
    // If URL parsing fails for whatever reason, fall back to a normal fetch
    return event.respondWith(fetch(event.request));
  }
});

// Handle skip waiting message
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});