# Periodic Background Synchronization

## Overview
CoNest implements the **Periodic Background Synchronization API** to automatically sync offline data and refresh cached content in the background, even when the app isn't actively being used.

## What It Does

Periodic Background Sync allows the app to:
- ✅ **Sync offline queue automatically** - Queued operations (bills, chores, tasks created offline) are synced periodically
- ✅ **Work in background** - Syncs happen even when the app is closed or not in use
- ✅ **Respect user engagement** - Browser schedules syncs based on user activity and network conditions
- ✅ **Save battery** - Syncs are optimized by the browser to minimize battery impact

## How It Works

### Registration
When the app loads, it automatically registers a periodic sync task:
- **Tag**: `sync-offline-queue`
- **Minimum Interval**: 1 hour (browser may extend this)
- **Trigger**: Browser schedules syncs based on:
  - User engagement with the app
  - Network connectivity (Wi-Fi preferred)
  - Device battery level
  - Other browser optimizations

### Service Worker Handler
When the periodic sync event fires:
1. Service worker receives `periodicsync` event
2. Sends message to all open app clients
3. Client-side sync manager processes the sync
4. Offline queue is synced
5. Cache is refreshed

## Browser Support

### ✅ Supported
- **Chrome/Edge 80+** (Desktop & Android)
- **Opera 67+**
- **Samsung Internet 13+**

### ❌ Not Supported
- **Firefox** (No support)
- **Safari** (No support)
- **iOS Safari** (No support)

**Note**: This is an experimental API. Support may change in future browser versions.

## Implementation Details

### Client-Side (`sync-manager.js`)

#### Registration
```javascript
window.registerPeriodicSync()
```
- Registers periodic sync with service worker
- Returns `true` if successful, `false` if not supported

#### Check Status
```javascript
window.checkPeriodicSync()
```
- Checks if periodic sync is registered
- Returns `true` if registered, `false` otherwise

#### Unregister
```javascript
window.unregisterPeriodicSync()
```
- Removes periodic sync registration
- Useful for testing or if user wants to disable

### Service Worker (`service-worker.js`)

#### Event Listener
```javascript
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sync-offline-queue') {
    event.waitUntil(syncOfflineQueueInWorker());
  }
});
```

#### Message Handling
Service worker listens for messages from clients and triggers sync when needed.

## Testing

### 1. Verify Registration

**In Browser Console:**
```javascript
// Check if periodic sync is registered
window.checkPeriodicSync().then(registered => {
  console.log('Periodic sync registered:', registered);
});
```

**Expected Output:**
- `true` if supported and registered
- `false` if not supported or not registered

### 2. Manual Registration

**In Browser Console:**
```javascript
// Manually register periodic sync
window.registerPeriodicSync().then(success => {
  console.log('Registration result:', success);
});
```

### 3. Check Service Worker Logs

1. Open DevTools → **Application** tab
2. Click **Service Workers** in left sidebar
3. Check console for `[PeriodicSync]` logs
4. Look for: `[PeriodicSync] Registered periodic background sync`

### 4. Test Periodic Sync

**Note**: Periodic sync events are scheduled by the browser and may not fire immediately. The browser considers:
- User engagement
- Network conditions
- Battery level
- Time since last sync

**To test immediately:**
1. Use the manual sync button (queue indicator)
2. Or wait for the browser to schedule a sync (may take hours)

### 5. Verify Sync Behavior

1. **Create offline data:**
   - Go offline
   - Create a bill, chore, or task
   - Data should be queued

2. **Go back online:**
   - Manual sync should work immediately
   - Periodic sync will also sync when scheduled

3. **Check logs:**
   - Look for `[Service Worker] Periodic sync event: sync-offline-queue`
   - Look for `[Sync] Periodic sync triggered by service worker`

## Configuration

### Minimum Interval

The current implementation uses a **1 hour minimum interval**:
```javascript
minInterval: 60 * 60 * 1000 // 1 hour
```

**Note**: The browser may extend this interval based on:
- User engagement (more engagement = more frequent syncs)
- Network conditions (Wi-Fi = more frequent, cellular = less frequent)
- Battery level (low battery = less frequent)
- Other browser optimizations

### Changing the Interval

To change the minimum interval, edit `sync-manager.js`:
```javascript
await registration.periodicSync.register('sync-offline-queue', {
  minInterval: 30 * 60 * 1000, // 30 minutes (example)
});
```

**Recommended intervals:**
- **15-30 minutes**: For apps requiring frequent updates
- **1 hour**: Good balance (current setting)
- **2-4 hours**: For apps with less frequent updates
- **24 hours**: For apps that can wait longer

## Limitations

### Browser Control
- Browser controls when syncs actually occur
- Syncs may be delayed or skipped based on browser optimizations
- Cannot guarantee exact timing

### User Engagement
- More engaged users get more frequent syncs
- Inactive users may experience longer intervals
- This is by design to save battery and data

### Network Requirements
- Syncs only occur when online
- Browser prefers Wi-Fi over cellular
- May skip syncs on metered connections

### Experimental API
- API is still experimental
- Behavior may change in future browser versions
- Not all browsers support it

## Troubleshooting

### Periodic Sync Not Registering

**Check:**
1. ✅ Browser supports Periodic Background Sync (Chrome/Edge 80+)
2. ✅ Service worker is registered and active
3. ✅ App is served over HTTPS or localhost
4. ✅ Check console for registration errors

**Common Issues:**
- **Not supported**: Use Chrome/Edge 80+ or Opera 67+
- **Service worker not active**: Check DevTools → Application → Service Workers
- **Not HTTPS**: Periodic sync requires secure context

### Syncs Not Occurring

**Why syncs might not fire:**
- Browser hasn't scheduled one yet (may take hours)
- Low user engagement (browser optimizes for active users)
- Network conditions (browser may wait for Wi-Fi)
- Battery level (low battery = fewer syncs)

**Solutions:**
- Use manual sync for immediate syncing
- Increase app engagement (browser rewards active users)
- Wait for browser to schedule sync
- Check service worker logs for sync events

### Checking Sync Status

**In Console:**
```javascript
// Check if registered
window.checkPeriodicSync().then(status => {
  console.log('Registered:', status);
});

// Get all registered tags (if supported)
navigator.serviceWorker.ready.then(reg => {
  if (reg.periodicSync) {
    reg.periodicSync.getTags().then(tags => {
      console.log('Registered tags:', tags);
    });
  }
});
```

## Best Practices

1. **Don't rely on exact timing** - Browser controls when syncs occur
2. **Provide manual sync option** - Users can sync immediately if needed
3. **Handle gracefully** - App should work even if periodic sync fails
4. **Respect user data** - Only sync when necessary
5. **Test on real devices** - Behavior may differ from desktop

## Related Features

Periodic Background Sync works alongside:
- **Offline Queue** - Stores operations created offline
- **Automatic Sync** - Syncs when user comes back online
- **Manual Sync** - User-triggered sync via button
- **Service Worker** - Handles background sync events

## Summary

Periodic Background Sync provides a way to keep the app's data fresh and sync offline operations automatically, even when the user isn't actively using the app. While the browser controls the exact timing, this feature ensures that data is eventually synced and the app stays up-to-date.

**Key Benefits:**
- ✅ Automatic background syncing
- ✅ Works even when app is closed
- ✅ Battery-efficient (browser-optimized)
- ✅ Respects user engagement and network conditions

**Limitations:**
- ⚠️ Browser controls timing (not guaranteed)
- ⚠️ Not supported in all browsers
- ⚠️ Experimental API (may change)

