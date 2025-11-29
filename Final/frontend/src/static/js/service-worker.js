// Service Worker for CoNest - Offline Support
const CACHE_NAME = 'conest-v1';
const OFFLINE_PAGE = '/offline.html';

// Assets to cache on install
const STATIC_ASSETS = [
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
  '/manifest.json',
  '/static/css/styles.css',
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
  console.log('[Service Worker] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching static assets');
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[Service Worker] Some assets failed to cache:', err);
        // Continue even if some assets fail
        return Promise.resolve();
      });
    })
  );
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // Take control of all pages immediately
  return self.clients.claim();
});

// Periodic Background Sync event - sync offline queue and refresh cache (Phase 4)
self.addEventListener('periodicsync', (event) => {
  console.log('[Service Worker] Periodic sync event:', event.tag);
  
  if (event.tag === 'sync-offline-queue') {
    event.waitUntil(
      syncOfflineQueueInWorker().catch((error) => {
        console.error('[Service Worker] Periodic sync failed:', error);
      })
    );
  }
});

// Sync offline queue from service worker context
async function syncOfflineQueueInWorker() {
  try {
    // Get all clients (open tabs/windows)
    const clients = await self.clients.matchAll();
    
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
    
    console.log('[Service Worker] Periodic sync completed');
  } catch (error) {
    console.error('[Service Worker] Periodic sync error:', error);
    throw error;
  }
}

// Refresh cached data for common API endpoints
async function refreshCachedData() {
  // Note: API endpoints require authentication, so we'll let the client-side
  // sync manager handle the actual data refresh when it receives the message
  console.log('[Service Worker] Periodic sync: Requesting cache refresh from clients');
  
  // The actual cache refresh will be handled by the client-side code
  // when it receives the PERIODIC_SYNC message and calls syncOfflineQueue
}

// Listen for messages from clients
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PERIODIC_SYNC') {
    console.log('[Service Worker] Received periodic sync request from client');
    syncOfflineQueueInWorker();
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

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      // Return cached version if available
      if (cachedResponse) {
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

          // Cache successful responses
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });

          return response;
        })
        .catch(() => {
          // Network failed - check if it's a navigation request
          if (request.mode === 'navigate') {
            // Return offline page for navigation requests
            return caches.match(OFFLINE_PAGE);
          }
          // For other requests, return a basic offline response
          return new Response('Offline', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({
              'Content-Type': 'text/plain',
            }),
          });
        });
    })
  );
});

