// app-ready.js
// Sets a global promise `window.appReadyPromise` and flag `window.appReady`
// Resolves when the page has fully loaded (window.load) or after a short timeout.
(function(){
  if (window.appReadyPromise) return;
  window.appReady = (document.readyState === 'complete');
  window.appReadyPromise = new Promise((resolve) => {
    if (window.appReady) return resolve();
    function markReady(){ window.appReady = true; resolve(); }
    // Prefer the load event (ensures CSS, images and fonts finished loading)
    window.addEventListener('load', markReady, { once: true });
    // Fallback: ensure we resolve after 10s to avoid blocking forever
    setTimeout(() => { if (!window.appReady) markReady(); }, 10000);
  });
  window.waitForAppReady = function(){ return window.appReadyPromise; };
})();
