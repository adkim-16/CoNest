// Common functionality for all authenticated pages

// Require authentication
requireAuth();

// Offline notification banner (Phase 3: Enhanced)
function createOfflineBanner() {
  const banner = document.createElement('div');
  banner.id = 'offline-banner';
  banner.className = 'fixed top-0 left-0 right-0 bg-yellow-500 text-white px-4 py-2 text-center text-sm font-medium z-50 hidden';
  banner.innerHTML = `
    <div class="flex items-center justify-center space-x-4">
      <div class="flex items-center space-x-2">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414" />
        </svg>
        <span id="offline-banner-text">You're currently offline. Showing cached data.</span>
        <span id="offline-queue-count" class="hidden font-semibold">(<span id="queue-count-number">0</span> queued)</span>
      </div>
      <button 
        id="manual-sync-button" 
        class="hidden bg-white text-yellow-600 px-3 py-1 rounded-md hover:bg-yellow-50 text-xs font-semibold transition-colors"
        title="Sync queued operations"
      >
        <span id="sync-button-text">Sync Now</span>
        <span id="sync-button-spinner" class="hidden inline-block">
          <svg class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </span>
      </button>
    </div>
  `;
  document.body.appendChild(banner);
  
  // Add click handler for manual sync button
  const syncButton = document.getElementById('manual-sync-button');
  if (syncButton) {
    syncButton.addEventListener('click', async () => {
      if (!navigator.onLine) {
        alert('Cannot sync while offline. Please check your internet connection.');
        return;
      }
      
      if (window.syncOfflineQueue) {
        syncButton.disabled = true;
        const syncText = document.getElementById('sync-button-text');
        const syncSpinner = document.getElementById('sync-button-spinner');
        
        if (syncText) syncText.classList.add('hidden');
        if (syncSpinner) syncSpinner.classList.remove('hidden');
        
        try {
          await window.syncOfflineQueue();
        } catch (error) {
          console.error('Manual sync error:', error);
        } finally {
          syncButton.disabled = false;
          if (syncText) syncText.classList.remove('hidden');
          if (syncSpinner) syncSpinner.classList.add('hidden');
        }
      }
    });
  }
  
  return banner;
}

// Show/hide offline banner (Phase 3: Enhanced with queue info)
async function updateOfflineBanner() {
  let banner = document.getElementById('offline-banner');
  if (!banner) {
    banner = createOfflineBanner();
  }
  
  const bannerText = document.getElementById('offline-banner-text');
  const queueCountSpan = document.getElementById('offline-queue-count');
  const queueCountNumber = document.getElementById('queue-count-number');
  const syncButton = document.getElementById('manual-sync-button');
  
  if (!navigator.onLine) {
    banner.classList.remove('hidden');
    if (bannerText) {
      bannerText.textContent = 'You\'re currently offline. Showing cached data.';
    }
    
    // Update queue count if available
    if (window.getQueueCount && queueCountSpan && queueCountNumber) {
      try {
        const count = await window.getQueueCount();
        if (count > 0) {
          queueCountNumber.textContent = count;
          queueCountSpan.classList.remove('hidden');
          // Show sync button when there are queued items
          if (syncButton) {
            syncButton.classList.remove('hidden');
            // Disable if offline, enable if online
            if (navigator.onLine) {
              syncButton.disabled = false;
              syncButton.classList.remove('opacity-50', 'cursor-not-allowed');
              syncButton.classList.add('hover:bg-yellow-50');
            } else {
              syncButton.disabled = true;
              syncButton.classList.add('opacity-50', 'cursor-not-allowed');
              syncButton.classList.remove('hover:bg-yellow-50');
            }
          }
        } else {
          queueCountSpan.classList.add('hidden');
          if (syncButton) {
            syncButton.classList.add('hidden');
          }
        }
      } catch (error) {
        console.error('Error getting queue count:', error);
      }
    }
    
    // Add padding to body to prevent content from being hidden behind banner
    document.body.style.paddingTop = '40px';
  } else {
    banner.classList.add('hidden');
    document.body.style.paddingTop = '0';
  }
}

// Update queue count in banner
window.updateOfflineBannerQueue = async function() {
  if (!navigator.onLine) {
    await updateOfflineBanner();
  }
};

// Show cached data indicator (called when data is loaded from cache)
window.showCachedDataIndicator = function() {
  const banner = document.getElementById('offline-banner');
  const bannerText = document.getElementById('offline-banner-text');
  
  if (banner && bannerText && !navigator.onLine) {
    bannerText.textContent = 'You\'re currently offline. Showing cached data.';
    banner.classList.remove('hidden');
    document.body.style.paddingTop = '40px';
  }
};

// Fetch household members
async function getHouseholdMembers() {
  try {
    const response = await fetchWithAuth('/api/users/household/members');
    if (!response || !response.ok) {
      throw new Error('Failed to fetch household members');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching household members:', error);
    return { householdName: null, memberCount: 0, members: [] };
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const userNameDisplay = document.getElementById('user-name-display');
  const userInitialDisplay = document.getElementById('user-initial-display');
  const logoutButton = document.getElementById('logout-button');
  const householdDisplay = document.querySelectorAll('.household-name-display');

  // Fetch and display user info with household name
  try {
    const response = await fetchWithAuth('/api/auth/me');
    if (response && response.ok) {
      const userData = await response.json();
      
      // Update user info in localStorage
      setUser(userData);
      
      // Display user name
      if (userNameDisplay) {
        userNameDisplay.textContent = userData.firstName || userData.username;
      }
      
      // Display user initial
      if (userInitialDisplay) {
        const initial = (userData.firstName || userData.username).charAt(0).toUpperCase();
        userInitialDisplay.textContent = initial;
      }
      
      // Display household name
      if (householdDisplay.length > 0 && userData.householdName) {
        householdDisplay.forEach(element => {
          element.textContent = userData.householdName;
        });
      }
    }
  } catch (error) {
    console.error('Error fetching user info:', error);
    // Fallback to stored user info
  const user = getUser();
  if (user) {
    if (userNameDisplay) {
      userNameDisplay.textContent = user.firstName || user.username;
    }
    if (userInitialDisplay) {
      const initial = (user.firstName || user.username).charAt(0).toUpperCase();
      userInitialDisplay.textContent = initial;
      }
      if (householdDisplay.length > 0 && user.householdName) {
        householdDisplay.forEach(element => {
          element.textContent = user.householdName;
        });
      }
    }
  }

  // Handle logout
  if (logoutButton) {
    logoutButton.addEventListener('click', async (e) => {
      e.preventDefault();

      try {
        // Call logout endpoint (optional with JWT)
        await fetchWithAuth('/api/auth/logout', {
          method: 'POST',
        });
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        // Clear local storage and redirect
        removeAuthToken();
        window.location.href = '/';
      }
    });
  }

  // Set up offline/online event listeners
  updateOfflineBanner();
  window.addEventListener('online', async () => {
    await updateOfflineBanner();
    // Update sync button state when coming back online
    const syncButton = document.getElementById('manual-sync-button');
    if (syncButton && window.getQueueCount) {
      const count = await window.getQueueCount();
      if (count > 0) {
        syncButton.disabled = false;
        syncButton.classList.remove('opacity-50', 'cursor-not-allowed');
        syncButton.classList.add('hover:bg-yellow-50');
      }
    }
  });
  window.addEventListener('offline', async () => {
    await updateOfflineBanner();
    // Disable sync button when going offline
    const syncButton = document.getElementById('manual-sync-button');
    if (syncButton) {
      syncButton.disabled = true;
      syncButton.classList.add('opacity-50', 'cursor-not-allowed');
      syncButton.classList.remove('hover:bg-yellow-50');
    }
  });
});
