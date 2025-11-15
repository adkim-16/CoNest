# Team Project: Milestone 2

## Team Members
- Bryan Phillips
- Ricky Rodriguez
- Alyssa Kim 


## Progress Report

### Completed Features

* **User Authentication & Authorization**
  - User registration with username, email, and password
  - User login with JWT token-based authentication
  - User logout functionality
  - Password hashing using bcrypt with salt rounds
  - Access control middleware protecting all private routes

* **Database Integration**
  - MariaDB database container configured
  - Complete database schema with 8 tables (users, households, household_members, chores, bills, bill_payments, supplies, tasks, agreements)
  - Auto-migration for missing columns in existing tables
  - Seed data for testing

* **API Endpoints**
  - All major endpoints fetch data from database (95%+ dynamic)
  - RESTful API design with proper HTTP methods
  - Error handling and validation
  - User household-based data isolation

* **Frontend Pages**
  - Login page with authentication
  - Registration page with form validation
  - Dashboard with real-time statistics from database
  - Chores management page
  - Bills management page
  - Supplies & Inventory page
  - Tasks management page
  - Agreements page
  - Roommates management page with role-based access

* **Dynamic Data Display**
  - All pages fetch data from API endpoints
  - Real-time updates and statistics
  - User-specific data filtering based on household membership

* **Household Management**
  - Household creation
  - Invite code system for joining households
  - Role-based access control (admin/member)
  - Member management (add, remove, promote/demote)

### What is Not Done

* **Advanced Features**
  - Chore assignment rules and automatic rotation
  - Bill payment reminders and notifications
  - Task dependencies and project management features
  - Agreement versioning and history
  - Supply expiration notifications
  - Email notifications for important events

* **UI/UX Enhancements**
  - Mobile responsive design optimization
  - Advanced filtering and search functionality
  - Data visualization charts and graphs
  - Drag-and-drop interfaces for task/chore management

* **Testing & Documentation**
  - Comprehensive unit tests
  - Integration tests
  - API documentation with examples
  - User guide documentation

---

## Authentication and Authorization

### Techniques Used

**Authentication:**
- **JWT (JSON Web Tokens)**: Stateless authentication using signed tokens
- **bcrypt**: Password hashing with 10 salt rounds for secure password storage
- **Bearer Token**: Tokens sent in Authorization header as `Bearer <token>`

**Authorization:**
- **Middleware-based**: `authenticateToken` middleware validates JWT on protected routes
- **Household-based isolation**: Users can only access data from their household
- **Role-based access**: Admin users have additional permissions (remove members, change roles)

### Data Storage

**Client-side (Browser):**
- JWT token stored in `localStorage` as `conest_auth_token`
- User information stored in `localStorage` as `conest_user`
- Token automatically included in API requests via `fetchWithAuth` helper

**Server-side (Database):**
- User credentials: `users` table stores `username`, `email`, and `password_hash`
- No plaintext passwords stored
- JWT secret key stored in `.env` file as `API_SECRET_KEY`

### Access Control Implementation

1. **Token Validation**: Every protected route uses `authenticateToken` middleware that:
   - Extracts token from `Authorization: Bearer <token>` header
   - Verifies token signature using `API_SECRET_KEY`
   - Checks token expiration (24-hour validity)
   - Attaches user info (`id`, `username`, `email`) to `req.user`

2. **Household Isolation**: All data queries filter by user's `household_id`:
   - User's household is determined from `household_members` table
   - All CRUD operations check household membership
   - Users cannot access data from other households

3. **Role-based Permissions**: 
   - Admin users can remove members and change roles
   - Household creator cannot be removed or demoted
   - Regular members have read/write access to household data

4. **Unauthorized Access Handling**:
   - Missing or invalid tokens return 401 Unauthorized
   - Frontend automatically redirects to login on 401 responses
   - Protected pages check authentication before loading

---

### Page Implementation Progress

| Page | Status | Wireframe |
|------|--------|-----------|
| Login | ✅ | - |
| Register | ✅ | - |
| Dashboard | ✅ | - |
| Chores | ✅ | - |
| Bills | ✅ | - |
| Supplies | ✅ | - |
| Tasks | ✅ | - |
| Agreements | ✅ | - |
| Roommates | ✅ | - |

**Total Pages:** 9/9 (80 complete)



## API Documentation

### Authentication Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `POST` | `/api/auth/login` | `{ "username": "string", "password": "string" }` | `{ "message": "login successful", "user": { "id": 1, "username": "bryan", "email": "bryan@example.com", "firstName": "Bryan", "lastName": "Phillips", "householdName": "Team O House", "householdId": 1 }, "token": "jwt_token_here" }` | `200` Success<br>`400` Missing username/password<br>`401` Invalid credentials<br>`500` Server error |
| `POST` | `/api/auth/register` | `{ "username": "string", "email": "string", "password": "string", "firstName": "string" (optional), "lastName": "string" (optional) }` | `{ "message": "registration successful", "user": { "id": 5, "username": "newuser", "email": "newuser@example.com", "firstName": "New", "lastName": "User" }, "token": "jwt_token_here" }` | `201` Created<br>`400` Missing required fields or password < 6 chars<br>`409` Username/email already exists<br>`500` Server error |
| `POST` | `/api/auth/logout` | None (requires Authorization header) | `{ "message": "logout successful" }` | `200` Success<br>`401` Missing/invalid token |
| `GET` | `/api/auth/me` | None (requires Authorization header) | `{ "id": 1, "username": "bryan", "email": "bryan@example.com", "firstName": "Bryan", "lastName": "Phillips", "dateCreated": "2024-01-01T00:00:00.000Z", "householdName": "Team O House", "householdId": 1 }` | `200` Success<br>`401` Missing/invalid token<br>`404` User not found<br>`500` Server error |

### User Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/users/` | None (requires Authorization header) | `{ "data": [{ "id": 1, "username": "bryan", "email": "bryan@example.com", "firstName": "Bryan", "lastName": "Phillips", "dateCreated": "2024-01-01T00:00:00.000Z" }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/users/:id` | None (requires Authorization header) | `{ "id": 1, "username": "bryan", "email": "bryan@example.com", "firstName": "Bryan", "lastName": "Phillips", "dateCreated": "2024-01-01T00:00:00.000Z" }` | `200` Success<br>`401` Unauthorized<br>`404` User not found<br>`500` Server error |
| `GET` | `/api/users/household/members` | None (requires Authorization header) | `{ "householdName": "Team O House", "householdId": 1, "inviteCode": "ABC1", "currentUserRole": "admin", "memberCount": 4, "members": [{ "id": 1, "username": "bryan", "email": "bryan@example.com", "firstName": "Bryan", "lastName": "Phillips", "dateCreated": "2024-01-01T00:00:00.000Z", "role": "admin", "isCreator": true }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/create` | `{ "name": "string" }` | `{ "householdId": 1, "householdName": "Team O House", "inviteCode": "ABC1", "message": "Household created successfully" }` | `201` Created<br>`400` Missing household name<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/join` | `{ "inviteCode": "string" }` | `{ "message": "Successfully joined household", "householdId": 1, "householdName": "Team O House" }` | `200` Success<br>`400` Missing invite code<br>`401` Unauthorized<br>`404` Invalid invite code<br>`409` Already in household<br>`500` Server error |
| `DELETE` | `/api/users/household/members/:memberId` | None (requires Authorization header) | `{ "message": "Member removed successfully" }` | `200` Success<br>`400` Invalid member ID or cannot remove self<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |
| `PUT` | `/api/users/household/members/:memberId/role` | `{ "role": "admin" \| "member" }` | `{ "message": "Role updated successfully", "memberId": 2, "newRole": "admin" }` | `200` Success<br>`400` Invalid role or cannot demote creator<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |

### Chores Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/chores/` | None (requires Authorization header) | `{ "data": [{ "id": "1", "title": "Clean bathroom", "status": "Pending", "deadline": "2024-12-20", "assignedTo": "bryan" }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/chores/` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | `{ "data": { "id": "5", "title": "Clean bathroom", "assignedTo": "bryan", "deadline": "2024-12-20", "status": "Pending" } }` | `201` Created<br>`400` Missing title/assignedTo or invalid status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `GET` | `/api/chores/current-week` | None (requires Authorization header) | `{ "data": [{ "id": 1, "name": "Clean bathroom", "description": null, "assignedTo": 1, "assignedToName": "Bryan Phillips", "frequency": "weekly", "dueDate": "2024-12-20", "status": "Pending" }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/chores/assignment-rules` | None (requires Authorization header) | `{ "data": [] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/chores/:id` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | `{ "data": { "id": "1", "title": "Clean bathroom", "assignedTo": "bryan", "deadline": "2024-12-20", "status": "Completed" } }` | `200` Success<br>`400` Missing title/assignedTo or invalid status<br>`401` Unauthorized<br>`404` Chore not found<br>`500` Server error |

### Bills Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/bills/` | None (requires Authorization header) | `{ "data": [{ "id": "1", "title": "Electricity", "total": 120.50, "paidBy": "ricky", "deadline": "2024-12-25", "status": "Paid", "split": ["bryan", "ricky", "casey"], "share": [{ "name": "bryan", "amount": 40.17, "paid": false, "amountPaid": 0 }, { "name": "ricky", "amount": 40.17, "paid": true, "amountPaid": 40.17 }], "yourShare": 40.17, "yourPaid": 0 }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/bills/` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | `{ "data": { "id": "5", "title": "Electricity", "total": 120.50, "paidBy": null, "deadline": "2024-12-25", "status": "Pending", "split": ["bryan", "ricky"], "share": [{ "name": "bryan", "amount": 60.25 }, { "name": "ricky", "amount": 60.25 }] } }` | `201` Created<br>`400` Missing required fields or invalid status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/bills/:id` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | `{ "data": { "id": "1", "title": "Electricity", "total": 120.50, "paidBy": "ricky", "deadline": "2024-12-25", "status": "Paid", "split": ["bryan", "ricky"], "share": [{ "name": "bryan", "amount": 60.25 }, { "name": "ricky", "amount": 60.25 }] } }` | `200` Success<br>`400` Missing required fields or invalid status<br>`401` Unauthorized<br>`404` Bill not found<br>`500` Server error |
| `GET` | `/api/bills/summary` | None (requires Authorization header) | `{ "totalMonthlyBills": 250.75, "youOwe": 83.58, "pendingBillsCount": 2 }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/bills/roommate-balances` | None (requires Authorization header) | `{ "data": [{ "username": "bryan", "firstName": "Bryan", "lastName": "Phillips", "totalOwed": 83.58, "totalPaid": 40.17, "balance": 43.41 }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |

### Tasks Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/tasks/` | None (requires Authorization header) | `{ "data": [{ "id": "1", "title": "Buy groceries", "description": "Weekly shopping", "priority": "high priority", "status": "Pending", "assignedTo": "bryan", "createdBy": "ricky", "dateCreated": "2024-12-01T00:00:00.000Z", "deadline": "2024-12-15" }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/tasks/` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | `{ "data": { "id": "5", "title": "Buy groceries", "description": "Weekly shopping", "priority": "high priority", "status": "Pending", "assignedTo": "bryan", "createdBy": "ricky", "dateCreated": "2024-12-01T00:00:00.000Z", "deadline": "2024-12-15" } }` | `201` Created<br>`400` Missing title/assignedTo or invalid status/priority<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/tasks/:id` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | `{ "data": { "id": "1", "title": "Buy groceries", "description": "Weekly shopping", "priority": "high priority", "status": "Completed", "assignedTo": "bryan", "createdBy": "ricky", "dateCreated": "2024-12-01T00:00:00.000Z", "deadline": "2024-12-15" } }` | `200` Success<br>`400` Missing title/assignedTo or invalid status/priority<br>`401` Unauthorized<br>`404` Task not found<br>`500` Server error |

### Supplies Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/supplies/` | None (requires Authorization header, optional query: `?shared=true` or `?shared=false`) | `{ "data": [{ "id": "1", "title": "Milk", "tag": "Food", "status": null, "addedBy": "bryan", "addedByName": "Bryan Phillips", "purchaseDate": "2024-12-01", "expDate": "2024-12-10", "isShared": true }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/supplies/summary` | None (requires Authorization header) | `{ "sharedItemsCount": 15, "personalItemsCount": 8 }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/supplies/` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | `{ "data": { "id": "5", "title": "Milk", "tag": "Food", "status": null, "addedBy": "bryan", "addedByName": "Bryan Phillips", "purchaseDate": "2024-12-01", "expDate": "2024-12-10", "isShared": true } }` | `201` Created<br>`400` Missing required fields or invalid tag/status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/supplies/:id` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | `{ "data": { "id": "1", "title": "Milk", "tag": "Food", "status": "Expiring Soon", "addedBy": "bryan", "addedByName": "Bryan Phillips", "purchaseDate": "2024-12-01", "expDate": "2024-12-10", "isShared": true } }` | `200` Success<br>`400` Missing required fields or invalid tag/status<br>`401` Unauthorized<br>`404` Supply not found<br>`500` Server error |

### Agreements Endpoints

| Method | Route | Request Body | Response Body | Status Codes |
|--------|-------|--------------|---------------|--------------|
| `GET` | `/api/agreements/` | None (requires Authorization header) | `{ "data": [{ "id": "1", "title": "Quiet Hours", "description": "No loud noise after 10 PM", "lastModified": "2024-12-01T00:00:00.000Z", "lastModifiedBy": "bryan", "lastModifiedByName": "Bryan Phillips", "dateCreated": "2024-12-01T00:00:00.000Z" }] }` | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/agreements/` | `{ "title": "string", "description": "string" (optional) }` | `{ "data": { "id": "5", "title": "Quiet Hours", "description": "No loud noise after 10 PM", "lastModified": "2024-12-01T00:00:00.000Z" } }` | `201` Created<br>`400` Missing title<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/agreements/:id` | `{ "title": "string", "description": "string" (optional) }` | `{ "data": { "id": "1", "title": "Quiet Hours", "description": "No loud noise after 10 PM", "lastModified": "2024-12-02T00:00:00.000Z" } }` | `200` Success<br>`400` Missing title<br>`401` Unauthorized<br>`404` Agreement not found<br>`500` Server error |

---

## Database ER Diagram


### Key Relationships:
- **users** ↔ **household_members** ↔ **households**: Many-to-many relationship
- **households** → **chores, bills, supplies, tasks, agreements**: One-to-many
- **users** → **chores, tasks** (assigned_to): Many-to-one
- **bills** ↔ **bill_payments** ↔ **users**: Many-to-many through junction table
- **users** → **agreements** (last_modified_by): Many-to-one

---

## Team Member Contributions

### Bryan Phillips

* Implemented user authentication system (login, register, logout)
* Designed and implemented database schema
* Created JWT-based authentication middleware
* Implemented household management system with invite codes
* Set up role-based access control (admin/member roles)
* Implemented chores API endpoints and frontend integration
* Created dashboard page with real-time statistics
* Database seed data setup and testing

### Ricky Rodriguez

* Implemented bills management system (API and frontend)
* Created bill splitting logic with equal distribution
* Implemented bill payment tracking system
* Built bills summary and statistics features
* Created supplies management API and frontend
* Implemented supplies filtering (shared/personal)
* Set up database connection and query utilities
* Implemented tasks API endpoints

### Alyssa Kim

* Implemented frontend authentication flow and token management
* Created all frontend JavaScript files for dynamic data loading
* Implemented agreements API and frontend
* Built roommates management page with role display
* Implemented dashboard data aggregation from multiple APIs
* Created common utilities and helper functions
* Set up frontend error handling and user feedback
* Implemented responsive navigation and UI components
* Fixed API endpoint issues and database column migrations

### Milestone Effort Contribution

| Bryan Phillips | Ricky Rodriguez | Alyssa Kim |
|----------------|-----------------|------------|
| 33%            | 33%             | 33%        |
