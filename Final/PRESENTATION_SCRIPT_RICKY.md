# Presentation Script - Ricky Rodriguez (~3 minutes)

## PWA & Offline Features (3 minutes)

**Transition from Bryan**
"Thanks, Bryan! Let me demonstrate the PWA features and offline functionality."

**Why Offline Matters (15 seconds):**
"Offline functionality is crucial because roommates often need to add bills or check supplies in areas with poor connectivity. Being able to create items offline and sync later ensures users never lose data."

**Installability Demo (30 seconds):**
**Open DevTools → Application → Manifest**
"CoNest is fully installable as a PWA. Here's our manifest with all required fields. Users can install it from the browser and it runs like a native app."

**Offline Demo (1.5 minutes):**
1. **Go Online** - "Let me create a bill while online - it saves immediately."
2. **Go Offline** - "Now I'll go offline using DevTools. Notice the offline banner appears."
3. **Create Offline** - "I'll create a new bill offline. It's queued in IndexedDB and appears in the UI immediately."
4. **View Cached** - "I can navigate to other pages - they load from cache. All previously loaded data is viewable."
5. **Go Online & Sync** - "When I go back online, the app automatically syncs. The queued bill is now on the server."

**Code Discussion: Service Worker (30 seconds):**
**Open `frontend/src/static/js/service-worker.js` - show fetch handler**
"Our service worker uses cache-first for static assets and pages. API requests aren't cached - they're queued offline and synced when online."

**Code Discussion: Sync Manager (30 seconds):**
**Open `frontend/src/static/js/sync-manager.js` - show syncOfflineQueue**
"The sync manager stores offline operations in IndexedDB. When connection is restored, it automatically processes the queue with retry logic."

**Individual Contributions (45 seconds):**
"I implemented the bills API with payment splitting logic, built the supplies and tasks APIs, created payment tracking and statistics, implemented IndexedDB storage for the offline queue, built the complete sync manager with automatic sync, developed periodic background sync functionality, and created deployment documentation."

**Conclusion (15 seconds):**
"CoNest is a fully functional PWA with secure authentication, comprehensive household management, and robust offline capabilities. Thank you!"

---

## Total Time: ~3 minutes
