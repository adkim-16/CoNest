// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    console.log('[SW Register] 🚀 Registering service worker...');
    navigator.serviceWorker
      .register('/static/js/service-worker.js')
      .then((registration) => {
        console.log('[SW Register] ✅ Service worker registered:', registration.scope);
        
        // Check if service worker is already active
        if (registration.active) {
          console.log('[SW Register] ✅ Service worker is active');
        }
        if (registration.installing) {
          console.log('[SW Register] 🔧 Service worker is installing...');
        }
        if (registration.waiting) {
          console.log('[SW Register] ⏳ Service worker is waiting...');
        }
        
        // Check for updates periodically
        setInterval(() => {
          registration.update();
        }, 60000); // Check every minute

        // Listen for updates
        registration.addEventListener('updatefound', () => {
          console.log('[SW Register] 🔄 Service worker update found');
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            console.log(`[SW Register] 📊 Service worker state: ${newWorker.state}`);
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[SW Register] ✅ New service worker available');
            }
          });
        });
      })
      .catch((error) => {
        console.error('[SW Register] ❌ Registration failed:', error);
      });
  });
} else {
  console.warn('[SW Register] ⚠️ Service workers not supported');
}

