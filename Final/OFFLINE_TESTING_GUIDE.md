# Complete Offline Capabilities Testing Guide

## Quick Start Testing

### Prerequisites
1. Start your application (frontend and backend running)
2. Log in to the app
3. Open Chrome DevTools (F12)

---

## Phase 1: Testing View Cached Data Offline

### Step 1: Verify Cache Initialization

1. **Open DevTools** → **Application** tab
2. In the left sidebar, expand **IndexedDB**
3. You should see `conest_cache` database
4. Expand it to see:
   - `api_cache` (for cached GET responses)
   - `offline_queue` (for queued operations)

**Console Check:**
```javascript
// Verify cache database exists
indexedDB.databases().then(dbs => {
  const cacheDB = dbs.find(db => db.name === 'conest_cache');
  console.log(cacheDB ? '✅ Cache initialized' : '❌ Cache not found');
});
```

### Step 2: Load Data While Online (Cache It)

1. **Navigate to different pages while online:**
   - Go to Dashboard
   - Go to Bills page
   - Go to Chores page
   - Go to Tasks page
   - Go to Supplies page
   - Go to Agreements page
   - Go to Roommates page

2. **Verify data is being cached:**
   - Open DevTools → **Application** → **IndexedDB** → `conest_cache` → `api_cache`
   - You should see entries like:
     - `/api/bills/`
     - `/api/chores/`
     - `/api/tasks/`
     - etc.

3. **Check console logs:**
   - Look for: `[Cache] Cached response for: /api/...`

### Step 3: Test Offline Viewing

1. **Enable offline mode:**
   - DevTools → **Network** tab
   - Click the dropdown (usually says "No throttling")
   - Select **"Offline"**
   - OR: DevTools → **Application** tab → Check **"Offline"** checkbox

2. **Verify offline indicator:**
   - Yellow banner should appear at top: "You're currently offline. Showing cached data."

3. **Navigate to previously visited pages:**
   - Go to Bills page → Should show cached bills
   - Go to Chores page → Should show cached chores
   - Go to Dashboard → Should show cached dashboard data

4. **Check console:**
   - Look for: `[fetchWithAuth] Serving cached data for: /api/...`

5. **Test navigation:**
   - Navigate between cached pages
   - All should work normally (viewing only)

### Step 4: Test Uncached Page (Expected Failure)

1. **While offline**, navigate to a page you've never visited
2. **Expected behavior:**
   - Error message: "You are currently offline and no cached data is available"
   - This is correct behavior

---

## Phase 2: Testing Create/Edit Offline with Auto-Sync

### Step 1: Verify Queue Store

1. **Open DevTools** → **Application** → **IndexedDB** → `conest_cache`
2. Verify `offline_queue` store exists

**Console Check:**
```javascript
// Check queue count
window.getQueueCount().then(count => {
  console.log('Queue count:', count);
});
```

### Step 2: Test Creating Data Offline

1. **Go offline** (DevTools → Network → Offline)

2. **Create a new bill:**
   - Click "Add Bill" button
   - Fill in:
     - Bill Name: "Test Offline Bill"
     - Total Amount: 100.00
     - Due Date: (any future date)
     - Select roommates to split with
   - Click "Add Bill"

3. **Verify operation was queued:**
   - Check console: Should see queued POST request
   - Check DevTools → **Application** → **IndexedDB** → `conest_cache` → `offline_queue`
   - You should see a new entry with:
     - `method`: "POST"
     - `url`: "/api/bills/"
     - `data`: Your bill data

4. **Check queue indicator:**
   - Blue badge in bottom-right corner
   - Should show: "1 operation(s) queued"

5. **Check offline banner:**
   - Should show: "(1 queued)"
   - "Sync Now" button should appear (but disabled while offline)

### Step 3: Test Editing Data Offline

1. **While still offline**, edit an existing item:
   - Go to Bills page
   - Find an existing bill
   - Click "Mark Paid" (or edit if available)
   - Operation should be queued

2. **Verify in queue:**
   - Queue count should increase
   - Check `offline_queue` in IndexedDB

### Step 4: Test Multiple Operations

1. **While offline**, create multiple items:
   - Create 2-3 bills
   - Create 1-2 chores (if available)
   - Create 1-2 tasks

2. **Verify queue:**
   - Queue indicator should show: "X operation(s) queued"
   - Offline banner should show: "(X queued)"

**Console Check:**
```javascript
// View all queued operations
window.getOfflineQueue().then(queue => {
  console.table(queue);
});
```

### Step 5: Test Automatic Sync

1. **Go back online:**
   - DevTools → **Network** tab → Select "Online"
   - OR: Uncheck "Offline" in Application tab

2. **Wait for auto-sync:**
   - Should happen within 1-2 seconds
   - Watch console for sync messages

3. **Verify sync:**
   - Console should show: `[Sync] Connection restored, syncing offline queue...`
   - Console should show: `[Sync] Successfully synced item...`
   - Green notification should appear: "✅ Successfully synced X operation(s)!"

4. **Check queue:**
   - Queue indicator should disappear (count = 0)
   - Check DevTools → `offline_queue` should be empty

5. **Verify data on server:**
   - Refresh the page
   - Your created/edited items should appear

### Step 6: Test Manual Sync

1. **Queue operations while offline:**
   - Create 2-3 items

2. **Go online**

3. **Click manual sync:**
   - Option 1: Click "Sync Now" button in offline banner
   - Option 2: Click the queue indicator in bottom-right corner

4. **Watch sync progress:**
   - Blue progress bar should appear at top
   - Should show: "Syncing offline operations..."
   - Should show: "X of Y completed (Z%)"
   - Progress updates in real-time

5. **Verify completion:**
   - Progress bar disappears
   - Success notification appears
   - Queue clears

**Console Check:**
```javascript
// Manually trigger sync
window.syncOfflineQueue().then(results => {
  console.log('Sync results:', results);
  // Should show: { success: X, failed: 0, total: X }
});
```

---

## Phase 3: Testing Enhanced UI Features

### Step 1: Test Enhanced Offline Banner

1. **Go offline**

2. **Verify banner:**
   - Yellow banner at top
   - Shows: "You're currently offline. Showing cached data."

3. **Queue operations:**
   - Create a bill
   - Banner should update: "(1 queued)"
   - "Sync Now" button appears (disabled while offline)

4. **Go online:**
   - "Sync Now" button becomes enabled
   - Click it to trigger manual sync

### Step 2: Test Sync Progress Indicator

1. **Queue 5+ operations while offline**

2. **Go online and sync:**
   - Either wait for auto-sync or click manual sync

3. **Watch progress:**
   - Blue progress bar appears at top-center
   - Shows: "Syncing offline operations..."
   - Shows: "1 of 5 completed (20%)"
   - Updates in real-time: "2 of 5 completed (40%)", etc.

4. **After completion:**
   - Progress bar disappears
   - Final notification appears

### Step 3: Test Enhanced Notifications

1. **Test success notification:**
   - Sync successful operations
   - Should see green notification with ✅
   - Message: "✅ Successfully synced X operation(s)!"
   - Disappears after 5 seconds

2. **Test error notification (simulate):**
   - Block API endpoint in Network tab
   - Try to sync
   - Should see red notification with ❌
   - Message: "❌ X operation(s) failed. Will retry when online."

### Step 4: Test Clickable Queue Indicator

1. **Queue operations while offline**

2. **Go online**

3. **Click queue indicator:**
   - Bottom-right blue badge
   - Should trigger sync
   - Indicator shows loading state
   - Updates after sync completes

### Step 5: Test Real-time Queue Updates

1. **Go offline**

2. **Create multiple items:**
   - Create bill → Queue count: 1
   - Create chore → Queue count: 2
   - Create task → Queue count: 3

3. **Verify indicators update:**
   - Offline banner: "(3 queued)"
   - Queue indicator: "3 operation(s) queued"
   - Both update in real-time

---

## Testing Periodic Background Sync

### Step 1: Verify Registration

**Console Check:**
```javascript
// Check if periodic sync is registered
window.checkPeriodicSync().then(registered => {
  console.log('Periodic sync registered:', registered);
});
```

### Step 2: Test Background Sync

1. **Queue operations while offline**

2. **Close the app/tab**

3. **Wait** (browser schedules sync based on engagement)

4. **Reopen app:**
   - Check if queued operations were synced
   - Check console for periodic sync messages

**Note:** Periodic sync is experimental and browser-dependent. It may not work in all browsers.

---

## Complete Test Scenario

### Full Workflow Test

1. **Start online:**
   - Log in
   - Visit all pages (cache data)
   - Verify cache in IndexedDB

2. **Go offline:**
   - Enable offline mode
   - Verify offline banner appears
   - Navigate to cached pages (should work)

3. **Create data offline:**
   - Create 3 bills
   - Create 2 chores
   - Create 2 tasks
   - Verify queue count: 7 operations

4. **Test manual sync:**
   - Go online
   - Click "Sync Now"
   - Watch progress indicator
   - Verify all operations sync

5. **Verify data:**
   - Refresh page
   - All created items should appear

---

## Troubleshooting

### Cache Not Working

**Symptoms:**
- No data when offline
- No `conest_cache` in IndexedDB

**Solutions:**
1. Check console for errors
2. Verify `cache.js` loads before `auth.js`
3. Clear browser cache and reload
4. Check Network tab - ensure API calls succeed (200 status)

### Operations Not Queuing

**Symptoms:**
- Operations fail when offline
- No entries in `offline_queue`

**Solutions:**
1. Verify you're actually offline
2. Check console for queue errors
3. Verify `sync-manager.js` is loaded
4. Check IndexedDB initialization

### Sync Not Working

**Symptoms:**
- Queue doesn't clear when online
- Operations remain in queue

**Solutions:**
1. Verify you're back online
2. Check console for sync errors
3. Try manual sync: `window.syncOfflineQueue()`
4. Check Network tab - ensure API endpoints accessible
5. Verify authentication token is valid

### Queue Indicator Not Updating

**Symptoms:**
- Queue count doesn't update
- Indicator doesn't appear

**Solutions:**
1. Check console for errors
2. Verify `updateQueueIndicator` function exists
3. Manually check queue: `window.getQueueCount()`

---

## Quick Reference Commands

### Console Commands

```javascript
// Check cache initialization
indexedDB.databases().then(dbs => {
  console.log('Databases:', dbs);
});

// Get cached data
window.getCachedResponse('/api/bills/').then(data => {
  console.log('Cached bills:', data);
});

// Check queue count
window.getQueueCount().then(count => {
  console.log('Queue count:', count);
});

// View all queued operations
window.getOfflineQueue().then(queue => {
  console.table(queue);
});

// Manually trigger sync
window.syncOfflineQueue().then(results => {
  console.log('Sync results:', results);
});

// Check periodic sync status
window.checkPeriodicSync().then(registered => {
  console.log('Periodic sync:', registered);
});
```

### DevTools Locations

- **IndexedDB**: Application tab → IndexedDB → `conest_cache`
- **Service Worker**: Application tab → Service Workers
- **Cache Storage**: Application tab → Cache Storage → `conest-v1`
- **Network**: Network tab (for offline mode toggle)
- **Console**: Console tab (for logs and commands)

---

## Expected Visual Indicators

### When Offline:
- ✅ Yellow banner at top: "You're currently offline. Showing cached data."
- ✅ Queue indicator (if queued): Blue badge bottom-right
- ✅ "Sync Now" button in banner (when queued)

### During Sync:
- ✅ Blue progress bar at top: "Syncing offline operations..."
- ✅ Progress updates: "X of Y completed (Z%)"

### After Sync:
- ✅ Green notification: "✅ Successfully synced X operation(s)!"
- ✅ Queue indicator disappears
- ✅ Offline banner updates

---

## Testing Checklist

### Phase 1: View Cached Data
- [ ] Cache initializes on page load
- [ ] Data caches when online
- [ ] Cached data displays when offline
- [ ] Navigation works between cached pages
- [ ] Error shown for uncached pages

### Phase 2: Create/Edit Offline
- [ ] Operations queue when offline
- [ ] Queue indicator appears
- [ ] Queue persists across page reloads
- [ ] Auto-sync works when online
- [ ] Manual sync works
- [ ] Retry logic works (test with blocked API)

### Phase 3: Enhanced UI
- [ ] Enhanced offline banner shows queue count
- [ ] Manual sync button works
- [ ] Sync progress indicator shows
- [ ] Notifications appear (success/error)
- [ ] Queue indicator is clickable
- [ ] Real-time queue updates work

### Periodic Sync
- [ ] Periodic sync registers
- [ ] Background sync works (if supported)

---

## Notes

- **Cache Expiry**: Cached data expires after 24 hours
- **Retry Logic**: Failed operations retry up to 3 times
- **Queue Persistence**: Queue persists across browser sessions
- **Browser Support**: Some features (periodic sync) require Chrome/Edge 80+
- **Service Worker**: Must be registered for offline functionality

---

## Success Criteria

✅ All cached pages load when offline  
✅ All create/edit operations queue when offline  
✅ Queue syncs automatically when online  
✅ Manual sync works  
✅ Visual indicators update correctly  
✅ Notifications appear appropriately  
✅ Progress indicator shows during sync  
✅ Queue persists across sessions  

