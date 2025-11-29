// Service worker registration

// Activate a ready-to-use service worker with no user prompt.
function newServiceWorkerReady(worker) {
  if (!worker) return;
  console.log('[SW Register] New service worker is ready; activating without prompt:', worker);
  worker.postMessage({ type: 'SKIP_WAITING' });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    console.log('[SW Register] 🚀 Registering service worker...');
    // Register the service worker at the root so it can control ALL pages
    // (/, /dashboard, /chores, etc.), not just /static/* assets.
    navigator.serviceWorker
      .register('/service-worker.js')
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
          // Existing worker is waiting to activate.
          newServiceWorkerReady(registration.waiting);
        }
        
        // Check for updates
        setInterval(() => {
          registration.update();
        }, 60000); // Check every minute

        // Listen for updates
        registration.addEventListener('updatefound', () => {
          console.log('[SW Register] 🔄 Service worker update found', registration, navigator.serviceWorker.controller);
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            console.log(`[SW Register] 📊 Service worker state: ${newWorker.state}`);
            // When the new worker reaches "installed" and there is an existing controller,
            // it means an update is ready.
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[SW Register] ✅ New service worker available (installed)');
              newServiceWorkerReady(newWorker);
            }
          });
        });
      })
      .catch((error) => {
        console.error('[SW Register] ❌ Registration failed:', error);
      });

    // Ensure refresh is only called once across controller changes.
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  });
} else {
  console.warn('[SW Register] ⚠️ Service workers not supported');
}
