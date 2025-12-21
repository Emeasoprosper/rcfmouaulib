// firebase-messaging-sw.js
// Place this file in your ROOT directory (same folder as index.html)

importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// Your Firebase configuration
firebase.initializeApp({
  apiKey: "AIzaSyBPANF0iw6lf96D12fWT7g-BM9byDjdtHM",
  authDomain: "rcf-mouau-library.firebaseapp.com",
  projectId: "rcf-mouau-library",
  storageBucket: "rcf-mouau-library.firebasestorage.app",
  messagingSenderId: "472967717524",
  appId: "1:472967717524:web:1578075a65d43068d90a81",
  measurementId: "G-H0S0KZVLEK"
});

const messaging = firebase.messaging();

// Handle background notifications (when app is closed or minimized)
messaging.onBackgroundMessage((payload) => {
  console.log('📩 Background notification received:', payload);
  
  const notificationTitle = payload.notification?.title || 'New Update from RCF MOUAU';
  const notificationOptions = {
    body: payload.notification?.body || 'Check out what\'s new!',
    icon: '/IMG/LOGO.png',
    badge: '/IMG/icon-192.png',
    vibrate: [200, 100, 200],
    data: { 
      url: payload.data?.url || payload.fcmOptions?.link || '/',
      timestamp: Date.now()
    },
    actions: [
      { action: 'open', title: 'Open', icon: '/IMG/icon-192.png' },
      { action: 'close', title: 'Close', icon: '/IMG/icon-192.png' }
    ],
    tag: 'rcf-notification',
    requireInteraction: false,
    silent: false
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('🔔 Notification clicked:', event.action);
  
  event.notification.close();
  
  if (event.action === 'close') {
    return;
  }
  
  // Open or focus the app window
  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if app is already open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.focus();
            if (urlToOpen !== '/') {
              client.navigate(urlToOpen);
            }
            return;
          }
        }
        // If not open, open new window
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

console.log('✅ Firebase Messaging Service Worker loaded');