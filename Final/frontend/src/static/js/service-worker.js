// Service worker for offline support
const CACHE_NAME = 'conest-v2';
const OFFLINE_PAGE = '/offline.html';

// Static assets and core HTML pages to cache on install
const STATIC_ASSETS = [
  // Core HTML routes
  '/',
  '/dashboard',
  '/chores',
  '/bills',
  '/supplies',
  '/tasks',
  '/agreements',
  '/roommates',
  '/register',
  '/offline.html',
  // PWA manifest & styles
  '/manifest.json',
  '/static/css/styles.css',
  // Core JavaScript (feature pages load their own JS)
  '/static/js/auth.js',
  '/static/js/common.js',
  '/static/js/login.js',
  '/static/js/register.js',
  '/static/js/dashboard.js',
  '/static/js/chores.js',
  '/static/js/bills.js',
  '/static/js/supplies.js',
  '/static/js/tasks.js',
  '/static/js/agreements.js',
  '/static/js/roommates.js',
  '/static/img/home.png',
  '/static/img/check.png',
  '/static/img/chore.png',
  '/static/img/chores.png',
  '/static/img/dollar.png',
  '/static/img/email.png',
  '/static/img/hide.png',
  '/static/img/left-arrow.png',
  '/static/img/load.png',
  '/static/img/lock.png',
  '/static/img/plus.png',
  '/static/img/right-arrow.png',
  '/static/img/roommate.png',
  '/static/img/supplies.png',
  '/static/img/tasks.png',
  '/static/img/user.png',
  '/static/img/visible.png',
  '/static/img/icon-192.png',
  '/static/img/icon-512.png',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] 🔧 Installing service worker...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log(`[Service Worker] 📦 Caching ${STATIC_ASSETS.length} static assets`);
      return cache.addAll(STATIC_ASSETS).then(() => {
        console.log('[Service Worker] ✅ All static assets cached successfully');
        // Verify icons were cached
        return Promise.all([
          cache.match('/static/img/icon-192.png'),
          cache.match('/static/img/icon-512.png')
        ]).then(([icon192, icon512]) => {
          if (icon192) {
            console.log('[Service Worker] ✅ icon-192.png cached');
          } else {
            console.warn('[Service Worker] ⚠️ icon-192.png NOT cached');
          }
          if (icon512) {
            console.log('[Service Worker] ✅ icon-512.png cached');
          } else {
            console.warn('[Service Worker] ⚠️ icon-512.png NOT cached');
          }
        });
      }).catch((err) => {
        console.error('[Service Worker] ❌ Error caching assets:', err);
        // Continue even if some assets fail
        return Promise.resolve();
      });
    }).then(() => {
      console.log('[Service Worker] ✅ Service worker installed successfully');
    })
  );
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] 🚀 Activating service worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const oldCaches = cacheNames.filter(name => name !== CACHE_NAME);
      if (oldCaches.length > 0) {
        console.log(`[Service Worker] 🗑️ Cleaning up ${oldCaches.length} old cache(s)`);
      }
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[Service Worker] ✅ Service worker activated');
      // Verify we can control clients
      return self.clients.claim().then(() => {
        console.log('[Service Worker] ✅ Service worker is now controlling clients');
        // List all controlled clients
        return self.clients.matchAll().then((clients) => {
          console.log(`[Service Worker] 📱 Controlling ${clients.length} client(s)`);
        });
      });
    })
  );
});

// Periodic Background Sync event - sync offline queue and refresh cache (Phase 4)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sync-offline-queue') {
    console.log('[Service Worker] ⏰ Periodic background sync triggered');
    event.waitUntil(
      syncOfflineQueueInWorker().catch((error) => {
        console.error('[Service Worker] ❌ Periodic sync failed:', error);
      })
    );
  }
});

// Sync offline queue from service worker context
async function syncOfflineQueueInWorker() {
  try {
    console.log('[Service Worker] 🔄 Starting periodic sync...');
    // Get all clients (open tabs/windows)
    const clients = await self.clients.matchAll();
    console.log(`[Service Worker] 📡 Sending sync message to ${clients.length} client(s)`);
    
    // Send message to clients to sync offline queue
    // The client-side sync manager will handle the actual sync
    clients.forEach((client) => {
      client.postMessage({
        type: 'PERIODIC_SYNC',
        action: 'sync-offline-queue',
      });
    });

    // Also refresh cached data for common endpoints
    await refreshCachedData();
    console.log('[Service Worker] ✅ Periodic sync completed');
  } catch (error) {
    console.error('[Service Worker] ❌ Periodic sync error:', error);
    throw error;
  }
}

async function refreshCachedData() {
  // Client-side code handles authenticated API refresh after PERIODIC_SYNC.
}

// Listen for messages from clients
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'PERIODIC_SYNC') {
    syncOfflineQueueInWorker();
  }

  // Allow pages to request immediate activation of a waiting service worker.
  if (event.data.type === 'SKIP_WAITING') {
    console.log('[Service Worker] 🔁 SKIP_WAITING message received, activating new worker');
    self.skipWaiting();
  }
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Skip API requests - let them fail gracefully so the app can handle offline state
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Log all intercepted requests for debugging (especially icons)
  if (url.pathname.includes('icon') || url.pathname.includes('.png') || url.pathname.includes('.jpg') || url.pathname.includes('.jpeg')) {
    console.log(`[Service Worker] 🖼️ Intercepted image request: ${request.url} (mode: ${request.mode})`);
  } else {
    console.log(`[Service Worker] 🔍 Intercepted request: ${request.url} (mode: ${request.mode})`);
  }

  event.respondWith(
    // Try cache first with flexible matching
    caches.match(request, {ignoreSearch: true, ignoreVary: true}).then((cachedResponse) => {
      // Return cached version if available
      if (cachedResponse) {
        console.log(`[Service Worker] ✅ Serving from cache: ${request.url}`);
        return cachedResponse;
      }

      // Otherwise, fetch from network
      return fetch(request)
        .then((response) => {
          // Don't cache non-successful responses
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response for caching
          const responseToCache = response.clone();

          // Cache successful responses (including HTML pages when visited)
          // Use the URL as the key for more reliable matching
          caches.open(CACHE_NAME).then((cache) => {
            // Create a new request with just the URL to ensure consistent caching
            const cacheRequest = new Request(url.href, {
              method: request.method,
              headers: request.headers,
              mode: request.mode,
              credentials: request.credentials,
              cache: request.cache,
              redirect: request.redirect,
              referrer: request.referrer,
              integrity: request.integrity
            });
            cache.put(cacheRequest, responseToCache);
            console.log(`[Service Worker] 💾 Cached: ${url.href}`);
          });

          return response;
        })
        .catch(() => {
          // Network failed - try to find in cache with multiple strategies
          return caches.open(CACHE_NAME).then((cache) => {
            // First, try exact match
            return cache.match(request).then((cachedResponse) => {
              if (cachedResponse) {
                console.log(`[Service Worker] ✅ Found cached resource (exact match): ${request.url}`);
                return cachedResponse;
              }
              
              // Try matching by URL only (ignore search params and headers)
              return cache.match(url.href, {ignoreSearch: true, ignoreVary: true}).then((cachedResponse) => {
                if (cachedResponse) {
                  console.log(`[Service Worker] ✅ Found cached resource (URL match): ${url.href}`);
                  return cachedResponse;
                }
                
                // Try matching just the pathname
                return cache.match(url.pathname, {ignoreSearch: true, ignoreVary: true}).then((cachedResponse) => {
                  if (cachedResponse) {
                    console.log(`[Service Worker] ✅ Found cached resource (pathname match): ${url.pathname}`);
                    return cachedResponse;
                  }
                  
                  // For navigation requests, show offline page
                  if (request.mode === 'navigate') {
                    console.log(`[Service Worker] ⚠️ No cached page found for: ${request.url}, showing offline page`);
                    return caches.match(OFFLINE_PAGE);
                  }
                  
                  // For other requests (images, CSS, JS), return a basic offline response
                  console.log(`[Service Worker] ⚠️ No cached resource found for: ${request.url}`);
                  return new Response('Offline', {
                    status: 503,
                    statusText: 'Service Unavailable',
                    headers: new Headers({
                      'Content-Type': 'text/plain',
                    }),
                  });
                });
              });
            });
          });
        });
    })
  );
});
