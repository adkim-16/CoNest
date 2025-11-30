// Authentication utility functions
// Prevent redeclaration errors if script is loaded multiple times
if (typeof window.conestAuthLoaded === 'undefined') {
  window.conestAuthLoaded = true;

  const AUTH_TOKEN_KEY = 'conest_auth_token';
  const USER_KEY = 'conest_user';

  // Store token in localStorage
  window.setAuthToken = function(token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  };

  // Get token from localStorage
  window.getAuthToken = function() {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  };

  // Remove token from localStorage
  window.removeAuthToken = function() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  // Store user info
  window.setUser = function(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  };

  // Get user info
  window.getUser = function() {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  };

  // Check if user is authenticated
  window.isAuthenticated = function() {
    return !!window.getAuthToken();
  };

  // Make authenticated API request with caching support
  window.fetchWithAuth = async function(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const isOffline = !navigator.onLine;

    // For GET requests when offline, try cache first
    if (method === 'GET' && isOffline && window.getCachedResponse) {
      try {
        console.log(`[fetchWithAuth] Offline GET request - checking cache for: ${url}`);
        const cachedData = await window.getCachedResponse(url);
        if (cachedData) {
          console.log(`[fetchWithAuth] Serving cached data for: ${url}`);
          // Return a Response-like object with cached data
          return {
            ok: true,
            status: 200,
            statusText: 'OK (cached)',
            json: async () => cachedData,
            text: async () => JSON.stringify(cachedData),
            headers: new Headers(),
            cached: true, // Flag to indicate this is cached data
          };
        } else {
          console.log(`[fetchWithAuth] No cached data available for: ${url}`);
        }
      } catch (error) {
        console.warn('[fetchWithAuth] Error reading from cache:', error);
      }
    }

    // For POST/PUT/DELETE when offline, queue the operation (Phase 2)
    if ((method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') && isOffline) {
      if (window.addToOfflineQueue) {
        try {
          console.log(`[fetchWithAuth] Offline ${method} request - queueing: ${url}`);
          const requestData = options.body ? JSON.parse(options.body) : null;
          const queueId = await window.addToOfflineQueue(
            method,
            url,
            requestData,
            options.headers || {}
          );
          
          console.log(`[fetchWithAuth] Request queued successfully (ID: ${queueId})`);
          
          // Update queue indicator and offline banner
          if (window.getQueueCount && typeof window.updateQueueIndicator === 'function') {
            const count = await window.getQueueCount();
            console.log(`[fetchWithAuth] Queue count updated: ${count}`);
            await window.updateQueueIndicator(count);
          }
          // Also update offline banner if offline
          if (!navigator.onLine && window.updateOfflineBannerQueue) {
            await window.updateOfflineBannerQueue();
          }
          
          // Return a success response indicating the operation was queued
          return {
            ok: true,
            status: 202, // Accepted
            statusText: 'Request queued for offline sync',
            json: async () => ({ 
              message: 'Request queued for offline sync',
              queueId: queueId,
              offline: true 
            }),
            text: async () => JSON.stringify({ 
              message: 'Request queued for offline sync',
              queueId: queueId,
              offline: true 
            }),
            headers: new Headers(),
            queued: true, // Flag to indicate this was queued
          };
        } catch (error) {
          console.error('[fetchWithAuth] Error queueing request:', error);
          throw new Error('Failed to queue request. Please try again when online.');
        }
      } else {
        throw new Error('You are currently offline. Please check your internet connection.');
      }
    }

    // If offline and no cache/queue available, throw error
    if (isOffline) {
      throw new Error('You are currently offline and no cached data is available. Please check your internet connection.');
    }

    const token = window.getAuthToken();
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // If unauthorized, redirect to login
      if (response.status === 401) {
        window.removeAuthToken();
        window.location.href = '/';
        return;
      }

      // Cache successful GET responses
      if (method === 'GET' && response.ok && window.cacheResponse) {
        try {
          const data = await response.clone().json();
          await window.cacheResponse(url, data);
          console.log(`[fetchWithAuth] 💾 Cached GET response for: ${url}`);
        } catch (error) {
          // Response might not be JSON or cache might fail - that's okay
          console.warn('[fetchWithAuth] Could not cache response:', error);
        }
      }

      return response;
    } catch (error) {
      // Handle network errors - for POST/PUT/PATCH/DELETE, try to queue the request
      if ((method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') && window.addToOfflineQueue) {
        // Check if this is a network error (server unreachable, offline, etc.)
        const isNetworkError = error.message.includes('Failed to fetch') || 
                               error.message.includes('NetworkError') ||
                               error.message.includes('Network request failed') ||
                               !navigator.onLine;
        
        if (isNetworkError) {
          try {
            console.log(`[fetchWithAuth] Network failed for ${method} request - queueing: ${url}`);
            const requestData = options.body ? JSON.parse(options.body) : null;
            const queueId = await window.addToOfflineQueue(
              method,
              url,
              requestData,
              options.headers || {}
            );
            
            console.log(`[fetchWithAuth] Request queued successfully after network failure (ID: ${queueId})`);
            
            // Update queue indicator and offline banner
            if (window.getQueueCount && typeof window.updateQueueIndicator === 'function') {
              const count = await window.getQueueCount();
              console.log(`[fetchWithAuth] Queue count updated: ${count}`);
              await window.updateQueueIndicator(count);
            }
            if (window.updateOfflineBannerQueue) {
              await window.updateOfflineBannerQueue();
            }
            
            // Return a success response indicating the operation was queued
            return {
              ok: true,
              status: 202, // Accepted
              statusText: 'Request queued for offline sync',
              json: async () => ({ 
                message: 'Request queued for offline sync',
                queueId: queueId,
                offline: true 
              }),
              text: async () => JSON.stringify({ 
                message: 'Request queued for offline sync',
                queueId: queueId,
                offline: true 
              }),
              headers: new Headers(),
              queued: true, // Flag to indicate this was queued
            };
          } catch (queueError) {
            console.error('[fetchWithAuth] Error queueing request after network failure:', queueError);
            // Fall through to throw the original error
          }
        }
      }
      
      // Handle network errors - try cache one more time for GET requests
      if (method === 'GET' && window.getCachedResponse) {
        try {
          console.log(`[fetchWithAuth] Network failed, trying cache fallback for: ${url}`);
          const cachedData = await window.getCachedResponse(url);
          if (cachedData) {
            console.log(`[fetchWithAuth] Serving cached data after network failure for: ${url}`);
            return {
              ok: true,
              status: 200,
              statusText: 'OK (cached)',
              json: async () => cachedData,
              text: async () => JSON.stringify(cachedData),
              headers: new Headers(),
              cached: true,
            };
          }
        } catch (cacheError) {
          console.warn('[fetchWithAuth] Cache read failed:', cacheError);
        }
      }

      // If still no cache/queue, throw error
      if (error.message.includes('Failed to fetch') || !navigator.onLine) {
        throw new Error('Network error: You appear to be offline. Please check your internet connection.');
      }
      throw error;
    }
  };

  // Redirect to dashboard if already logged in
  window.redirectIfAuthenticated = function() {
    if (window.isAuthenticated()) {
      window.location.href = '/dashboard';
    }
  };

  // Redirect to login if not authenticated
  window.requireAuth = function() {
    if (!window.isAuthenticated()) {
      window.location.href = '/';
    }
  };

}
