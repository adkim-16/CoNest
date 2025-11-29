# Final Team Project

## Team Members
- Bryan Phillips
- Ricky Rodriguez
- Alyssa Kim

## Progress Report

### Completed Features

* **User Authentication & Authorization** - JWT-based authentication with bcrypt password hashing and protected routes
* **Database Integration** - MariaDB with complete schema (9 tables) and auto-migration support
* **API Endpoints** - Complete RESTful API with 100% dynamic data, error handling, and household-based data isolation
* **Frontend Pages** - All 9 pages fully implemented with dynamic data loading and CRUD operations
* **Household Management** - Household creation, invite codes, role-based access control (admin/member), and member management
* **PWA Capabilities** - Service worker with offline functionality, installable app with manifest, and offline data synchronization
* **Offline Support** - Offline queue system for creating/editing items when offline, automatic sync when connection is restored
* **Mobile Responsive Design** - Responsive UI using Tailwind CSS

### Known Issues & Limitations

* **Periodic Background Sync Browser Support** - Only supported in Chrome/Edge 80+, Opera 67+, and Samsung Internet 13+. Firefox and Safari do not support this feature
* **Offline API Data** - API data is not cached. Users can view previously loaded data and create new items offline, but cannot view fresh data without a connection
* **Chore Assignment Algorithm** - The automatic chore assignment feature (ensuring no roommate gets the same chore twice in a row) is not yet fully implemented
* **Push Notifications** - Push notifications for bill deadlines, chore assignments, and task reminders are not implemented
* **Real-time Updates** - The app does not support real-time updates when multiple users are viewing the same data simultaneously

---

## Authentication & Authorization

### Techniques Used

**Authentication:**
- **JWT (JSON Web Tokens)**: Stateless authentication using signed tokens with 24-hour expiration
- **bcrypt**: Password hashing with 10 salt rounds for secure password storage
- **Bearer Token**: Tokens sent in Authorization header as `Bearer <token>`

**Authorization:**
- **Middleware-based**: `authenticateToken` middleware validates JWT on all protected routes
- **Household-based isolation**: Users can only access data from their household
- **Role-based access**: Admin users have additional permissions (remove members, change roles)

### Data Storage

**Client-side (Browser):**
- JWT token stored in `localStorage` as `conest_auth_token`
- User information stored in `localStorage` as `conest_user`
- Offline queue stored in IndexedDB for operations created while offline

**Server-side (Database):**
- User credentials: `users` table stores `username`, `email`, and `password_hash` (bcrypt hashed)
- JWT secret key stored in `.env` file as `API_SECRET_KEY`
- Household relationships stored in `household_members` table with role assignments

### Access Control

1. **Token Validation**: Every protected route validates JWT token from `Authorization: Bearer <token>` header, verifies signature, checks expiration (24-hour validity), and returns 401 if invalid
2. **Household Isolation**: All data queries filter by user's `household_id` from `household_members` table. Users cannot access data from other households
3. **Role-based Permissions**: Admin users can remove members and change roles. Household creator cannot be removed or demoted. Regular members have read/write access to household data
4. **Unauthorized Access Handling**: Missing/invalid tokens return 401 Unauthorized. Frontend automatically redirects to login on 401 responses

---

## PWA Capabilities

### Pages and Navigation

| Page | Route | Offline Functionality |
|------|-------|----------------------|
| **Login** | `/` | ✅ Page cached, requires online for authentication |
| **Register** | `/register` | ✅ Page cached, requires online for registration |
| **Dashboard** | `/dashboard` | ✅ Page cached, view cached data offline |
| **Chores** | `/chores` | ✅ Page cached, view/edit offline (queued for sync) |
| **Bills** | `/bills` | ✅ Page cached, view/edit offline (queued for sync) |
| **Supplies** | `/supplies` | ✅ Page cached, view/edit offline (queued for sync) |
| **Tasks** | `/tasks` | ✅ Page cached, view/edit offline (queued for sync) |
| **Agreements** | `/agreements` | ✅ Page cached, view/edit offline (queued for sync) |
| **Roommates** | `/roommates` | ✅ Page cached, view offline, manage requires online |
| **Offline** | `/offline.html` | ✅ Always available offline |

**Navigation:** Client-side routing via Express.js. Navigation bar on all authenticated pages. Offline indicator banner and queue indicator for pending operations.

### Offline Functionality

**What Works Offline:**
- ✅ All HTML pages and static assets (CSS, JavaScript, images) cached and accessible
- ✅ Previously loaded data can be viewed
- ✅ Users can create/edit items offline (queued in IndexedDB)
- ✅ Automatic sync when connection is restored
- ✅ Manual sync button available

**What Requires Online:**
- ❌ User authentication and registration
- ❌ Viewing fresh data from the API
- ❌ Joining/leaving households and managing members
- ❌ Syncing offline queue

### Caching Strategy

**Cache-First with Network Fallback** for static assets and pages, combined with **Offline Queue** for API operations:

- **Static Assets**: Cached on service worker installation. Cache checked first, network used as fallback
- **HTML Pages**: Cached when first visited, served from cache on subsequent visits
- **API Requests**: NOT cached. When offline, requests queued in IndexedDB and synced when connection restored (up to 3 retry attempts)
- **Cache Versioning**: Cache name `conest-v2`. Old caches cleaned up on service worker activation

**Why This Strategy:** Fast loading from cache, offline viewing of previously loaded data, data integrity (fresh API data when online), offline creation capability, graceful degradation with offline page.

### Installability

The app is fully installable as a PWA with Web App Manifest, Service Worker, icons (192x192 and 512x512), standalone display mode, theme colors, and app shortcuts. Installation available via browser prompt (desktop) or "Add to Home Screen" (mobile).

---

## API Documentation

### Authentication Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `POST` | `/api/auth/login` | `{ "username": "string", "password": "string" }` | Authenticates user, returns JWT token and user info | `200` Success<br>`400` Missing fields<br>`401` Invalid credentials<br>`500` Server error |
| `POST` | `/api/auth/register` | `{ "username": "string", "email": "string", "password": "string", "firstName": "string" (optional), "lastName": "string" (optional) }` | Creates new user account. Password must be at least 6 characters | `201` Created<br>`400` Missing fields or password < 6 chars<br>`409` Username/email exists<br>`500` Server error |
| `POST` | `/api/auth/logout` | None (requires Authorization header) | Logs out current user | `200` Success<br>`401` Missing/invalid token |
| `GET` | `/api/auth/me` | None (requires Authorization header) | Returns current authenticated user's information | `200` Success<br>`401` Missing/invalid token<br>`404` User not found<br>`500` Server error |

### User Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/users/` | None (requires Authorization header) | Retrieves all users in current user's household | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/users/:id` | None (requires Authorization header) | Retrieves a specific user by ID (same household only) | `200` Success<br>`401` Unauthorized<br>`404` User not found<br>`500` Server error |
| `GET` | `/api/users/household/members` | None (requires Authorization header) | Returns all household members with roles and invite code | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/create` | `{ "name": "string" }` | Creates a new household, sets creator as admin | `201` Created<br>`400` Missing name<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/join` | `{ "inviteCode": "string" }` | Joins a household using invite code | `200` Success<br>`400` Missing code<br>`401` Unauthorized<br>`404` Invalid code<br>`409` Already in household<br>`500` Server error |
| `DELETE` | `/api/users/household/members/:memberId` | None (requires Authorization header) | Removes a member (admin only, cannot remove self or creator) | `200` Success<br>`400` Invalid ID<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |
| `PUT` | `/api/users/household/members/:memberId/role` | `{ "role": "admin" \| "member" }` | Updates member's role (admin only, cannot demote creator) | `200` Success<br>`400` Invalid role<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |

### Chores Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/chores/` | None (requires Authorization header) | Retrieves all chores for household | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/chores/` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | Creates a new chore (default status: "Pending") | `201` Created<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `GET` | `/api/chores/current-week` | None (requires Authorization header) | Returns chores for current week | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/chores/assignment-rules` | None (requires Authorization header) | Returns chore assignment rules (reserved for future) | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/chores/:id` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | Updates an existing chore | `200` Success<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Chore not found<br>`500` Server error |

### Bills Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/bills/` | None (requires Authorization header) | Retrieves all bills with payment splits | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/bills/` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | Creates a new bill with equal splits | `201` Created<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/bills/:id` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | Updates a bill and recalculates splits | `200` Success<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Bill not found<br>`500` Server error |
| `GET` | `/api/bills/summary` | None (requires Authorization header) | Returns summary statistics (monthly bills, amount owed, pending count) | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/bills/roommate-balances` | None (requires Authorization header) | Returns balance information for all roommates | `200` Success<br>`401` Unauthorized<br>`500` Server error |

### Tasks Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/tasks/` | None (requires Authorization header) | Retrieves all tasks for household | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/tasks/` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | Creates a new task (default priority: "medium priority", status: "Pending") | `201` Created<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/tasks/:id` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | Updates an existing task | `200` Success<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Task not found<br>`500` Server error |

### Supplies Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/supplies/` | None (requires Authorization header, optional query: `?shared=true` or `?shared=false`) | Retrieves all supplies, can filter by shared status | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/supplies/summary` | None (requires Authorization header) | Returns counts of shared and personal items | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/supplies/` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | Creates a new supply item | `201` Created<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/supplies/:id` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | Updates an existing supply item | `200` Success<br>`400` Missing fields<br>`401` Unauthorized<br>`404` Supply not found<br>`500` Server error |

### Agreements Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/agreements/` | None (requires Authorization header) | Retrieves all agreements for household | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/agreements/` | `{ "title": "string", "description": "string" (optional) }` | Creates a new agreement section | `201` Created<br>`400` Missing title<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/agreements/:id` | `{ "title": "string", "description": "string" (optional) }` | Updates an existing agreement | `200` Success<br>`400` Missing title<br>`401` Unauthorized<br>`404` Agreement not found<br>`500` Server error |

---

## Database ER Diagram

![ER Diagram](frontend/src/static/img/erdiagram.png)

The database schema consists of 9 tables: **users**, **households**, **household_members**, **chores**, **bills**, **bill_payments**, **supplies**, **tasks**, and **agreements**.

---

## Team Member Contributions

### Bryan Phillips

* Database schema design and implementation (9 tables)
* Authentication system (JWT and bcrypt)
* Household management with invite codes and role-based access control
* Chores API endpoints
* Dashboard page implementation
* Service worker registration and caching strategy
* Docker containerization and deployment

### Ricky Rodriguez

* Bills API with payment splitting logic and balance tracking
* Supplies management system with expiration tracking
* Tasks API with priority and status management
* Payment tracking and statistics features
* IndexedDB storage for offline queue
* Sync manager for offline data synchronization
* Periodic background sync functionality

### Alyssa Kim

* Frontend JavaScript for dynamic data loading across all pages
* Agreements API and roommates management interface
* Responsive UI components using Tailwind CSS
* Offline functionality UI (banners, indicators, sync buttons)
* Error handling and user feedback systems
* Service worker fetch handlers and caching logic
* PWA manifest configuration and installability features

### Project Effort Contribution

| Milestone   | Bryan Phillips | Ricky Rodriguez | Alyssa Kim |
|-------------|----------------|-----------------|------------|
| Proposal    | 33.33%         | 33.33%          | 33.33%     |
| Milestone 1 | 33.33%         | 33.33%          | 33.33%     |
| Milestone 2 | 33.33%         | 33.33%          | 33.33%     |
| Final       | 33.33%         | 33.33%          | 33.33%     |
|-------------|----------------|-----------------|------------|
| **TOTAL:**  | **133.32%**    | **133.32%**     | **133.32%** |

*Note: Each milestone row totals 100% (33.33% × 3 = 99.99%, rounded to 100%). Individual totals represent cumulative contribution across all milestones.*
