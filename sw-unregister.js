// Temporary helper to force clients to pick up the new service worker
// and clear old caches. Safe to include; will quietly noop if APIs missing.
(function(){
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function(regs){
        regs.forEach(function(r){ r.unregister().catch(()=>{}); });
      }).catch(()=>{});
    }
    if (window.caches && caches.keys) {
      caches.keys().then(function(keys){
        keys.forEach(function(k){
          try { if (k && k.toString().toLowerCase().includes('rcf')) caches.delete(k); } catch(e){}
        });
      }).catch(()=>{});
    }
  } catch(e) {}
})();
