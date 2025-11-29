# Presentation Coordination Guide

## Total Presentation Time: 10 minutes (3 minutes per person)

## Presentation Flow

### Part 1: Alyssa Kim (3 minutes)
- **Introduction** (30 sec)
  - Project name, team members
  - Target audience and problem
- **UI/UX Demo** (1.5 min)
  - Navigate through pages on VM
  - Show responsive design
  - Create an item
- **Code Discussion** (30 sec)
  - Show fetchWithAuth helper
- **Individual Contributions** (1 min)
  - Frontend JavaScript
  - Agreements API
  - UI components
  - Offline UI
  - PWA manifest

**Handoff to Bryan**

---

### Part 2: Bryan Phillips (3 minutes)
- **Database Schema** (45 sec)
  - Show database structure
  - Explain household isolation
- **Authentication** (45 sec)
  - Show auth middleware
  - Show login endpoint
  - Explain security
- **API Demo** (30 sec)
  - Show bill creation in DevTools
- **Individual Contributions** (45 sec)
  - Database design
  - Authentication system
  - Household management
  - Chores API
  - Docker setup
- **Incomplete Features** (15 sec)
  - Brief mention of missing features

**Handoff to Ricky**

---

### Part 3: Ricky Rodriguez (3 minutes)
- **Why Offline Matters** (15 sec)
  - Brief explanation
- **Installability Demo** (30 sec)
  - Show manifest
  - Explain installation
- **Offline Demo** (1.5 min)
  - Go offline
  - Create item offline
  - View cached pages
  - Sync when online
- **Code Discussion** (1 min)
  - Service worker
  - Sync manager
- **Individual Contributions** (45 sec)
  - Bills API
  - Supplies/Tasks APIs
  - Payment tracking
  - IndexedDB
  - Sync manager
  - Periodic sync
- **Conclusion** (15 sec)
  - Summary
  - Thank you

---

## Key Demo Points to Cover

### Must Demonstrate:
1. ✅ **All Pages** - Quick navigation through main pages
2. ✅ **PWA Installability** - Show manifest in DevTools
3. ✅ **Offline Functionality** - Complete offline demo (create item, view cached, sync)
4. ✅ **Code Examples** - Show 2-3 key code files
5. ✅ **Individual Contributions** - Each person mentions their work

### Code Files to Show:
- `frontend/src/static/js/common.js` - fetchWithAuth (Alyssa)
- `database/db_schema/01_schema.sql` - Database schema (Bryan)
- `api/src/middleware/auth.js` - Authentication (Bryan)
- `api/src/routes/auth.js` - Login endpoint (Bryan)
- `frontend/src/static/js/service-worker.js` - Service worker (Ricky)
- `frontend/src/static/js/sync-manager.js` - Sync manager (Ricky)

---

## Tips for 10-Minute Presentation

1. **Practice Timing**: Each person must stay within 3 minutes
2. **Smooth Transitions**: Practice handoffs - they should be quick (5-10 seconds)
3. **VM Ready**: Have VM accessible and app running before starting
4. **Code Editor Ready**: Have all code files open in tabs before starting
5. **DevTools Ready**: Know how to quickly navigate DevTools
6. **Offline Demo Practice**: Practice the offline demo - it's the most time-sensitive
7. **Condense Contributions**: Keep individual contributions to 45-60 seconds each
8. **Skip Non-Essential**: Don't show every page in detail - just navigate quickly

---

## Time Breakdown

| Section | Presenter | Time |
|---------|-----------|------|
| Introduction | Alyssa | 30 sec |
| UI Demo | Alyssa | 1.5 min |
| Code (fetchWithAuth) | Alyssa | 30 sec |
| Alyssa Contributions | Alyssa | 1 min |
| **Alyssa Total** | | **3 min** |
| Database Schema | Bryan | 45 sec |
| Authentication | Bryan | 45 sec |
| API Demo | Bryan | 30 sec |
| Bryan Contributions | Bryan | 45 sec |
| Incomplete Features | Bryan | 15 sec |
| **Bryan Total** | | **3 min** |
| Why Offline | Ricky | 15 sec |
| Installability | Ricky | 30 sec |
| Offline Demo | Ricky | 1.5 min |
| Code (Service Worker/Sync) | Ricky | 1 min |
| Ricky Contributions | Ricky | 45 sec |
| Conclusion | Ricky | 15 sec |
| **Ricky Total** | | **3 min** |
| **TOTAL** | | **9 min** |

*Note: 9 minutes of content + ~1 minute for transitions = ~10 minutes total*

---

## Checklist Before Recording

- [ ] VM is accessible and app is running
- [ ] All team members have practiced their 3-minute sections
- [ ] Code editor has all files open in tabs
- [ ] Browser DevTools is ready
- [ ] Offline demo has been practiced multiple times
- [ ] Transitions between speakers are smooth
- [ ] Screen recording software is ready
- [ ] Audio quality is good
- [ ] Timer/watch ready to track 3-minute segments

---

## Quick Reference: What Each Person Covers

### Alyssa (3 min)
- Introduction & problem
- UI demo (navigate pages, create item)
- fetchWithAuth code
- Frontend contributions

### Bryan (3 min)
- Database schema
- Authentication code
- API demo
- Backend contributions
- Incomplete features

### Ricky (3 min)
- Why offline matters
- Installability
- Complete offline demo
- Service worker & sync code
- Backend contributions
- Conclusion
