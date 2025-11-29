// Sync Manager - Handles syncing offline queue when user comes back online (Phase 2)

(function() {
  'use strict';

  const MAX_RETRIES = 3;

  // Sync all pending operations from offline queue (Phase 3: Enhanced with progress)
  window.syncOfflineQueue = async function() {
    if (!navigator.onLine) {
      console.log('[Sync] ❌ Cannot sync while offline');
      showSyncNotification('Cannot sync while offline. Please check your connection.', 'error');
      return { success: 0, failed: 0 };
    }

    if (!window.getOfflineQueue || !window.removeFromOfflineQueue) {
      console.warn('[Sync] ⚠️ Queue functions not available');
      return { success: 0, failed: 0 };
    }

    try {
      const queue = await window.getOfflineQueue();
      
      if (queue.length === 0) {
        console.log('[Sync] ✅ Queue is empty, nothing to sync');
        updateQueueIndicator(0);
        if (window.updateOfflineBannerQueue) {
          await window.updateOfflineBannerQueue();
        }
        return { success: 0, failed: 0 };
      }
      
      console.log(`[Sync] 🚀 Starting sync of ${queue.length} operation(s)`);
      // Show sync started notification
      showSyncProgress(queue.length, 0);

      // Sort by timestamp (oldest first)
      queue.sort((a, b) => a.timestamp - b.timestamp);

      const results = {
        success: 0,
        failed: 0,
        errors: [],
        total: queue.length,
      };

      let processed = 0;
      for (const item of queue) {
        processed++;
        showSyncProgress(queue.length, processed);
        // Skip items that have exceeded max retries
        if (item.retries >= MAX_RETRIES) {
          console.warn(`[Sync] Skipping item ${item.id} - max retries exceeded`);
          await window.removeFromOfflineQueue(item.id);
          results.failed++;
          continue;
        }

        try {
          console.log(`[Sync] 🔄 Syncing item ${item.id}: ${item.method} ${item.url} (attempt ${(item.retries || 0) + 1})`);
          const success = await syncQueueItem(item);
          if (success) {
            await window.removeFromOfflineQueue(item.id);
            results.success++;
            console.log(`[Sync] ✅ Successfully synced item ${item.id}`);
          } else {
            // Increment retry count
            await window.updateQueueItemRetry(item.id, (item.retries || 0) + 1);
            results.failed++;
            console.warn(`[Sync] ⚠️ Failed to sync item ${item.id}, will retry (retries: ${(item.retries || 0) + 1})`);
          }
        } catch (error) {
          console.error(`[Sync] ❌ Error syncing item ${item.id}:`, error);
          await window.updateQueueItemRetry(item.id, (item.retries || 0) + 1);
          results.failed++;
          results.errors.push({
            id: item.id,
            error: error.message,
          });
        }

        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Update queue indicator
      const remainingQueue = await window.getOfflineQueue();
      updateQueueIndicator(remainingQueue.length);
      
      // Update offline banner if offline
      if (window.updateOfflineBannerQueue) {
        await window.updateOfflineBannerQueue();
      }

      // Hide progress and show final notification
      hideSyncProgress();

      console.log(`[Sync] ✅ Sync completed: ${results.success} succeeded, ${results.failed} failed out of ${results.total} total`);

      // Show detailed notification (Phase 3: Enhanced)
      if (results.success > 0 && results.failed === 0) {
        showSyncNotification(`✅ Successfully synced ${results.success} operation(s)!`, 'success');
      } else if (results.success > 0 && results.failed > 0) {
        showSyncNotification(`⚠️ Synced ${results.success} operation(s). ${results.failed} failed and will retry.`, 'warning');
      } else if (results.failed > 0) {
        showSyncNotification(`❌ ${results.failed} operation(s) failed. Will retry when online.`, 'error');
      }

      return results;
    } catch (error) {
      console.error('[Sync] Error during sync:', error);
      throw error;
    }
  };

  // Sync a single queue item
  async function syncQueueItem(item) {
    try {
      const token = window.getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...item.headers,
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const options = {
        method: item.method,
        headers,
      };

      if (item.data && (item.method === 'POST' || item.method === 'PUT' || item.method === 'PATCH')) {
        options.body = JSON.stringify(item.data);
      }

      const response = await fetch(item.url, options);

      if (!response.ok) {
        // Don't retry on client errors (4xx), only server errors (5xx)
        if (response.status >= 400 && response.status < 500) {
          console.error(`[Sync] ❌ Client error for item ${item.id}: HTTP ${response.status}`);
          return false;
        }
        console.error(`[Sync] ❌ Server error for item ${item.id}: HTTP ${response.status}`);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log(`[Sync] ✅ Item ${item.id} synced successfully (HTTP ${response.status})`);

      // Update local cache if response has data
      if (response.status === 200 || response.status === 201) {
        try {
          const responseData = await response.json();
          if (window.cacheResponse && item.method === 'GET') {
            await window.cacheResponse(item.url, responseData);
          }
        } catch (e) {
          // Response might not be JSON, that's okay
        }
      }

      return true;
    } catch (error) {
      console.error(`[Sync] Error syncing item ${item.id}:`, error);
      throw error;
    }
  }

  // Show sync notification (Phase 3: Enhanced with better styling)
  function showSyncNotification(message, type = 'success') {
    let bgColor, icon;
    if (type === 'error') {
      bgColor = 'bg-red-500';
      icon = '❌';
    } else if (type === 'warning') {
      bgColor = 'bg-yellow-500';
      icon = '⚠️';
    } else {
      bgColor = 'bg-green-500';
      icon = '✅';
    }
    
    let notification = document.getElementById('sync-notification');
    if (!notification) {
      notification = document.createElement('div');
      notification.id = 'sync-notification';
      notification.className = `fixed top-12 left-1/2 transform -translate-x-1/2 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300 flex items-center space-x-2`;
      document.body.appendChild(notification);
    } else {
      notification.className = `fixed top-12 left-1/2 transform -translate-x-1/2 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300 flex items-center space-x-2`;
    }

    notification.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    notification.classList.remove('opacity-0', 'translate-y-[-10px]');
    notification.classList.add('opacity-100', 'translate-y-0');

    // Auto-hide after 5 seconds (or 7 for warnings/errors)
    const hideDelay = type === 'error' || type === 'warning' ? 7000 : 5000;
    setTimeout(() => {
      notification.classList.remove('opacity-100', 'translate-y-0');
      notification.classList.add('opacity-0', 'translate-y-[-10px]');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, hideDelay);
  }

  // Show sync progress (Phase 3)
  function showSyncProgress(total, processed) {
    let progressBar = document.getElementById('sync-progress');
    if (!progressBar) {
      progressBar = document.createElement('div');
      progressBar.id = 'sync-progress';
      progressBar.className = 'fixed top-12 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300';
      document.body.appendChild(progressBar);
    }

    const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;
    progressBar.innerHTML = `
      <div class="flex items-center space-x-3">
        <svg class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <div>
          <div class="text-sm font-semibold">Syncing offline operations...</div>
          <div class="text-xs opacity-90">${processed} of ${total} completed (${percentage}%)</div>
        </div>
      </div>
    `;
    progressBar.classList.remove('opacity-0', 'translate-y-[-10px]', 'hidden');
    progressBar.classList.add('opacity-100', 'translate-y-0');
  }

  // Hide sync progress
  function hideSyncProgress() {
    const progressBar = document.getElementById('sync-progress');
    if (progressBar) {
      progressBar.classList.remove('opacity-100', 'translate-y-0');
      progressBar.classList.add('opacity-0', 'translate-y-[-10px]');
      setTimeout(() => {
        if (progressBar.parentNode) {
          progressBar.classList.add('hidden');
        }
      }, 300);
    }
  }

  // Update queue indicator (Phase 3: Enhanced with click to sync)
  window.updateQueueIndicator = async function(count) {
    let indicator = document.getElementById('queue-indicator');
    
    if (count > 0) {
      if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'queue-indicator';
        indicator.className = 'fixed bottom-4 right-4 bg-blue-500 text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-2 cursor-pointer hover:bg-blue-600 transition-colors';
        indicator.title = 'Click to sync now';
        indicator.addEventListener('click', async () => {
          if (navigator.onLine && window.syncOfflineQueue) {
            indicator.classList.add('opacity-75');
            try {
              await window.syncOfflineQueue();
            } catch (error) {
              console.error('Sync error:', error);
            } finally {
              indicator.classList.remove('opacity-75');
            }
          } else {
            showSyncNotification('Cannot sync while offline', 'error');
          }
        });
        document.body.appendChild(indicator);
      }
      
      indicator.innerHTML = `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div class="flex flex-col">
          <span class="font-semibold">${count} operation(s) queued</span>
          <span class="text-xs opacity-90">Click to sync</span>
        </div>
      `;
      indicator.classList.remove('hidden');
      
      // Update offline banner if offline
      if (!navigator.onLine && window.updateOfflineBannerQueue) {
        await window.updateOfflineBannerQueue();
      }
    } else {
      if (indicator) {
        indicator.classList.add('hidden');
      }
      
      // Update offline banner
      if (window.updateOfflineBannerQueue) {
        await window.updateOfflineBannerQueue();
      }
    }
  }

  // Register Periodic Background Sync (Phase 4: Periodic Background Sync)
  window.registerPeriodicSync = async function() {
    if (!('serviceWorker' in navigator) || !('periodicSync' in ServiceWorkerRegistration.prototype)) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      if (!registration.periodicSync) {
        return false;
      }

      // Register periodic sync with minimum interval of 1 hour
      // The browser may extend this based on user engagement and network conditions
      await registration.periodicSync.register('sync-offline-queue', {
        minInterval: 60 * 60 * 1000, // 1 hour minimum
      });

      console.log('[PeriodicSync] ✅ Periodic background sync registered');
      return true;
    } catch (error) {
      console.error('[PeriodicSync] Registration failed:', error);
      return false;
    }
  };

  // Check if periodic sync is registered
  window.checkPeriodicSync = async function() {
    if (!('serviceWorker' in navigator) || !('periodicSync' in ServiceWorkerRegistration.prototype)) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      if (!registration.periodicSync) {
        return false;
      }

      const tags = await registration.periodicSync.getTags();
      return tags.includes('sync-offline-queue');
    } catch (error) {
      console.error('[PeriodicSync] Check failed:', error);
      return false;
    }
  };

  // Unregister periodic sync
  window.unregisterPeriodicSync = async function() {
    if (!('serviceWorker' in navigator) || !('periodicSync' in ServiceWorkerRegistration.prototype)) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      if (!registration.periodicSync) {
        return false;
      }

      await registration.periodicSync.unregister('sync-offline-queue');
      return true;
    } catch (error) {
      console.error('[PeriodicSync] Unregistration failed:', error);
      return false;
    }
  };

  // Listen for periodic sync messages from service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'PERIODIC_SYNC') {
        if (navigator.onLine) {
          window.syncOfflineQueue();
        }
      }
    });
  }

  // Initialize queue indicator on load
  window.addEventListener('load', async () => {
    if (window.getQueueCount) {
      const count = await window.getQueueCount();
      console.log(`[Sync] 📊 Initial queue count: ${count}`);
      updateQueueIndicator(count);
    }
    
    // Register Periodic Background Sync (if supported)
    if ('serviceWorker' in navigator && 'periodicSync' in ServiceWorkerRegistration.prototype) {
      const registered = await window.registerPeriodicSync();
      if (registered) {
        console.log('[PeriodicSync] ✅ Periodic sync registered on page load');
      } else {
        console.log('[PeriodicSync] ⚠️ Periodic sync not supported or registration failed');
      }
    }
  });

  // Listen for online event and sync
  window.addEventListener('online', async () => {
    console.log('[Sync] 🌐 Connection restored, starting auto-sync...');
    // Small delay to ensure connection is stable
    setTimeout(async () => {
      try {
        await window.syncOfflineQueue();
      } catch (error) {
        console.error('[Sync] ❌ Error during auto-sync:', error);
      }
    }, 1000);
  });

  // Periodically try to sync (in case online event didn't fire)
  setInterval(async () => {
    if (navigator.onLine && window.getQueueCount) {
      try {
        const count = await window.getQueueCount();
        if (count > 0) {
          await window.syncOfflineQueue();
        }
      } catch (error) {
        console.error('[Sync] Error during periodic sync:', error);
      }
    }
  }, 30000); // Check every 30 seconds

  // Update queue indicator periodically
  setInterval(async () => {
    if (window.getQueueCount) {
      const count = await window.getQueueCount();
      updateQueueIndicator(count);
    }
  }, 5000); // Update every 5 seconds
})();

