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
  './src/styles/main.css',
  './src/IMG/LOGO.png',
  './src/IMG/icon-192.png',  // ← ADD THIS
  './src/IMG/icon-512.png',  // ← ADD THIS
  './src/IMG/PASTQuestions.png',
  './src/IMG/OTHERBOOKS.png',
  './src/IMG/PHOTOS.png',
  './src/IMG/VIDEOS.png',
  './src/IMG/AUDIO.png'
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
  // Skip non-http requests
  if (!event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Network failed, try cache
        return caches.match(event.request)
          .then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            
            // For navigation, return index
            if (event.request.mode === 'navigate') {
              return caches.match('/index.html');
            }
            
            // Return offline response
            return new Response('Offline', {
              status: 503,
              statusText: 'Service Unavailable'
            });
          });
      })
  );
});

// Handle skip waiting message
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});