// PWA Install Handler - Custom install button and beforeinstallprompt

(function() {
  'use strict';

  let deferredPrompt = null;
  let installButton = null;

  // Listen for beforeinstallprompt event
  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later
    deferredPrompt = e;
    console.log('[Install] ✅ PWA install prompt available');
    
    // Show custom install button if it exists
    showInstallButton();
  });

  // Show install button
  function showInstallButton() {
    // Try to find existing install button
    installButton = document.getElementById('install-button');
    
    if (!installButton && deferredPrompt) {
      // Create install button if it doesn't exist
      installButton = document.createElement('button');
      installButton.id = 'install-button';
      installButton.className = 'fixed bottom-4 left-4 bg-black text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-2 hover:bg-gray-800 transition-colors';
      installButton.innerHTML = `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <span>Install App</span>
      `;
      
      installButton.addEventListener('click', async () => {
        if (!deferredPrompt) {
          return;
        }

        // Show the install prompt
        deferredPrompt.prompt();

        // Wait for the user to respond to the prompt
        const choiceResult = await deferredPrompt.userChoice;
        
        if (choiceResult.outcome === 'accepted') {
          console.log('[Install] ✅ User accepted the install prompt');
        } else {
          console.log('[Install] ❌ User dismissed the install prompt');
        }
        
        // Clear the deferredPrompt
        deferredPrompt = null;
        
        // Hide the install button
        hideInstallButton();
      });

      document.body.appendChild(installButton);
    } else if (installButton && deferredPrompt) {
      installButton.classList.remove('hidden');
    }
  }

  // Hide install button
  function hideInstallButton() {
    if (installButton) {
      installButton.classList.add('hidden');
    }
  }

  // Listen for app installed event
  window.addEventListener('appinstalled', () => {
    console.log('[Install] ✅ PWA was installed');
    deferredPrompt = null;
    hideInstallButton();
    
    // Show success message
    showInstallNotification('App installed successfully!');
  });

  // Show install notification
  function showInstallNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'fixed top-12 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300';
    notification.innerHTML = `<span>✅</span><span class="ml-2">${message}</span>`;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('opacity-0', 'translate-y-[-10px]');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  // Check if app is already installed
  if (window.matchMedia('(display-mode: standalone)').matches) {
    console.log('[Install] ℹ️ App is already installed (standalone mode)');
    // Hide install button if app is already installed
    hideInstallButton();
  }

  // Expose install function globally
  window.showInstallPrompt = function() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
    } else {
      alert('Install prompt is not available. The app may already be installed or your browser does not support installation.');
    }
  };
})();
