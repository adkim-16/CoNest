// Simple IndexedDB cache for API responses (Phase 1: View Cached Data)
// This allows viewing previously loaded data when offline

(function() {
  'use strict';

  const DB_NAME = 'conest_cache';
  const DB_VERSION = 2; // Increment version for new store
  const STORE_NAME = 'api_cache';
  const QUEUE_STORE_NAME = 'offline_queue';
  const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours
  const MAX_RETRIES = 3;

  let db = null;

  // Initialize IndexedDB
  window.initCache = async function() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('[Cache] Failed to open database:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        db = request.result;
        console.log('[Cache] ✅ Database initialized successfully');
        resolve(db);
      };

      request.onupgradeneeded = (event) => {
        const database = event.target.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          const objectStore = database.createObjectStore(STORE_NAME, { keyPath: 'url' });
          objectStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
        if (!database.objectStoreNames.contains(QUEUE_STORE_NAME)) {
          const queueStore = database.createObjectStore(QUEUE_STORE_NAME, { keyPath: 'id', autoIncrement: true });
          queueStore.createIndex('timestamp', 'timestamp', { unique: false });
          queueStore.createIndex('method', 'method', { unique: false });
        }
      };
    });
  };

  // Get database instance
  function getDB() {
    if (!db) {
      throw new Error('Cache database not initialized. Call initCache() first.');
    }
    return db;
  }

  // Store API response in cache
  window.cacheResponse = async function(url, data) {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const cacheItem = {
        url: url,
        data: data,
        timestamp: Date.now(),
      };

      await new Promise((resolve, reject) => {
        const request = store.put(cacheItem);
        request.onsuccess = () => {
          console.log(`[Cache] ✅ Cached response for: ${url}`);
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

      return true;
    } catch (error) {
      console.error('[Cache] Error caching response:', error);
      return false;
    }
  };

  // Get cached response
  window.getCachedResponse = async function(url) {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      return new Promise((resolve, reject) => {
        const request = store.get(url);
        request.onsuccess = () => {
          const result = request.result;
          if (!result) {
            console.log(`[Cache] ❌ No cached data found for: ${url}`);
            resolve(null);
            return;
          }

          // Check if cache is expired
          const age = Date.now() - result.timestamp;
          if (age > CACHE_EXPIRY) {
            // Delete expired cache
            const deleteTransaction = database.transaction([STORE_NAME], 'readwrite');
            const deleteStore = deleteTransaction.objectStore(STORE_NAME);
            deleteStore.delete(url);
            console.log(`[Cache] ⏰ Cache expired for: ${url} (age: ${Math.round(age / 1000 / 60)} minutes)`);
            resolve(null);
            return;
          }

          const ageMinutes = Math.round(age / 1000 / 60);
          console.log(`[Cache] ✅ Retrieved cached response for: ${url} (age: ${ageMinutes} minutes)`);
          resolve(result.data);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Error getting cached response:', error);
      return null;
    }
  };

  // Clear all cache
  window.clearCache = async function() {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      await new Promise((resolve, reject) => {
        const request = store.clear();
        request.onsuccess = () => {
          resolve();
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Error clearing cache:', error);
      throw error;
    }
  };

  // Add operation to offline queue (Phase 2)
  window.addToOfflineQueue = async function(method, url, data, headers = {}) {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([QUEUE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE_NAME);

      const queueItem = {
        method: method,
        url: url,
        data: data,
        headers: headers,
        timestamp: Date.now(),
        retries: 0,
      };

      const id = await new Promise((resolve, reject) => {
        const request = store.add(queueItem);
        request.onsuccess = () => {
          console.log(`[Queue] ✅ Queued ${method} request to ${url} (ID: ${request.result})`);
          resolve(request.result);
        };
        request.onerror = () => reject(request.error);
      });

      return id;
    } catch (error) {
      console.error('[Queue] Error adding to offline queue:', error);
      throw error;
    }
  };

  // Get all items from offline queue
  window.getOfflineQueue = async function() {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([QUEUE_STORE_NAME], 'readonly');
      const store = transaction.objectStore(QUEUE_STORE_NAME);

      return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => {
          const queue = request.result || [];
          console.log(`[Queue] 📋 Retrieved ${queue.length} item(s) from offline queue`);
          resolve(queue);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Queue] Error getting offline queue:', error);
      return [];
    }
  };

  // Remove item from offline queue
  window.removeFromOfflineQueue = async function(id) {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([QUEUE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE_NAME);

      await new Promise((resolve, reject) => {
        const request = store.delete(id);
        request.onsuccess = () => {
          console.log(`[Queue] ✅ Removed item ${id} from queue`);
          resolve();
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Queue] Error removing from queue:', error);
      throw error;
    }
  };

  // Update retry count for queue item
  window.updateQueueItemRetry = async function(id, retries) {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const database = getDB();
      const transaction = database.transaction([QUEUE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE_NAME);

      return new Promise((resolve, reject) => {
        const request = store.get(id);
        request.onsuccess = () => {
          const item = request.result;
          if (item) {
            item.retries = retries;
            store.put(item);
            resolve();
          } else {
            reject(new Error('Queue item not found'));
          }
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Queue] Error updating queue item:', error);
      throw error;
    }
  };

  // Get queue count
  window.getQueueCount = async function() {
    try {
      // Ensure cache is initialized
      if (!db) {
        await window.initCache();
      }
      const queue = await window.getOfflineQueue();
      return queue.length;
    } catch (error) {
      return 0;
    }
  };

  // Initialize on page load
  window.addEventListener('load', async () => {
    try {
      await window.initCache();
      console.log('[Cache] 🚀 Cache system ready');
    } catch (error) {
      console.error('[Cache] ❌ Initialization failed:', error);
    }
  });
})();

