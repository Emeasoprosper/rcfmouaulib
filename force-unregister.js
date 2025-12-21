// force-unregister.js - Run this BEFORE your main app loads
(async function() {
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      
      for (let registration of registrations) {
        await registration.unregister();
        console.log('✅ Unregistered old service worker');
      }
      
      // Clear all caches
      const cacheNames = await caches.keys();
      for (let cacheName of cacheNames) {
        await caches.delete(cacheName);
        console.log('✅ Cleared cache:', cacheName);
      }
      
      // Clear localStorage flags
      localStorage.removeItem('pwaInstalled');
      localStorage.removeItem('pwaPopupDismissed');
      localStorage.removeItem('downloadPopupDismissed');
      
      console.log('✅ All PWA data cleared');
    } catch (error) {
      console.error('❌ Cleanup failed:', error);
    }
  }
})();