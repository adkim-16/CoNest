// Quick Service Worker Test Script
// Run this in the browser console to test service worker functionality

async function testServiceWorker() {
  console.log('=== Service Worker Test ===\n');

  // 1. Check if service worker is supported
  if (!('serviceWorker' in navigator)) {
    console.error('❌ Service Workers are not supported in this browser');
    return;
  }
  console.log('✅ Service Workers are supported\n');

  // 2. Check online status
  console.log('📡 Online Status:', navigator.onLine ? '✅ Online' : '❌ Offline');
  console.log('');

  // 3. Check service worker registrations
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    console.log('📋 Service Worker Registrations:', registrations.length);
    
    if (registrations.length === 0) {
      console.warn('⚠️  No service workers registered. Make sure you\'ve loaded a page with the registration script.');
    } else {
      registrations.forEach((reg, index) => {
        console.log(`  ${index + 1}. Scope: ${reg.scope}`);
        console.log(`     State: ${reg.active ? '✅ Active' : reg.installing ? '⏳ Installing' : '⏸️  Waiting'}`);
        if (reg.active) {
          console.log(`     Script URL: ${reg.active.scriptURL}`);
        }
      });
    }
    console.log('');

    // 4. Check cache
    const cacheNames = await caches.keys();
    console.log('💾 Cache Storage:', cacheNames.length, 'cache(s)');
    
    if (cacheNames.length === 0) {
      console.warn('⚠️  No caches found. Service worker may not have installed yet.');
    } else {
      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        console.log(`  📦 ${cacheName}: ${keys.length} items`);
        
        // Show first 5 items
        keys.slice(0, 5).forEach((key, i) => {
          console.log(`     ${i + 1}. ${key.url}`);
        });
        if (keys.length > 5) {
          console.log(`     ... and ${keys.length - 5} more`);
        }
      }
    }
    console.log('');

    // 5. Test offline functionality
    console.log('🧪 Testing Offline Functionality:');
    console.log('   To test offline mode:');
    console.log('   1. Open DevTools → Network tab');
    console.log('   2. Set throttling to "Offline"');
    console.log('   3. Try navigating between pages');
    console.log('   4. Check if pages load from cache');
    console.log('');

    // 6. Check if service worker is controlling the page
    if (navigator.serviceWorker.controller) {
      console.log('✅ Service Worker is controlling this page');
      console.log(`   Controller: ${navigator.serviceWorker.controller.scriptURL}`);
    } else {
      console.log('⚠️  Service Worker is not controlling this page yet');
      console.log('   This is normal on first load. Refresh the page.');
    }

  } catch (error) {
    console.error('❌ Error testing service worker:', error);
  }
}

// Run the test
testServiceWorker();

// Export for manual testing
window.testServiceWorker = testServiceWorker;

