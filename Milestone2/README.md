# Team Project: Milestone 2

## Team Members
- Bryan Phillips
- Ricky Rodriguez
- Alyssa Kim 


## Progress Report

### Completed Features

* **User Authentication & Authorization** - JWT-based authentication with bcrypt password hashing and protected routes
* **Database Integration** - MariaDB with complete schema (9 tables) and auto-migration support
* **API Endpoints** - RESTful API with 95%+ dynamic data, error handling, and household-based data isolation
* **Frontend Pages** - All 9 pages implemented with dynamic data loading (Login, Register, Dashboard, Chores, Bills, Supplies, Tasks, Agreements, Roommates)
* **Household Management** - Household creation, invite codes, role-based access control (admin/member), and member management

### What is Not Done
  - Mobile responsive design
  - Button implementations for adding/editing items (chores, bills, supplies, tasks, agreements)
  - Offline functionality
  - App manifest and installable capabilities
  - Push notifications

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
| Page               | Status | Wireframe                                       |
| ------------------ | ------ | ----------------------------------------------- |
| Login              | ✅     | [wireframe](/Proposal/wireframes/login.png)     |
| Dashboard          | ✅     | [wireframe](/Proposal/wireframes/dash.png)      |
| Chores             | 85%    | [wireframe](/Proposal/wireframes/chores.png)    |
| Bills              | 85%    | [wireframe](/Proposal/wireframes/bills.png)     |
| Supplies           | 85%    | [wireframe](/Proposal/wireframes/supplies.png)  |
| Tasks              | 85%    | [wireframe](/Proposal/wireframes/tasks.png)     |
| Agreements         | 85%    | [wireframe](/Proposal/wireframes/agreement.png) |
| Registration       | ✅     | [wireframe](/Proposal/wireframes/register.png)  |
| Managing Roommates | 85%    | [wireframe](/Proposal/wireframes/roommate.png)  |


## API Documentation

### Authentication Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `POST` | `/api/auth/login` | `{ "username": "string", "password": "string" }` | Authenticates user with username/email and password. Returns JWT token and user info including household details. | `200` Success<br>`400` Missing username/password<br>`401` Invalid credentials<br>`500` Server error |
| `POST` | `/api/auth/register` | `{ "username": "string", "email": "string", "password": "string", "firstName": "string" (optional), "lastName": "string" (optional) }` | Creates new user account with hashed password. Returns JWT token and user info. Password must be at least 6 characters. | `201` Created<br>`400` Missing required fields or password < 6 chars<br>`409` Username/email already exists<br>`500` Server error |
| `POST` | `/api/auth/logout` | None (requires Authorization header) | Logs out current user. Client should remove token from storage. | `200` Success<br>`401` Missing/invalid token |
| `GET` | `/api/auth/me` | None (requires Authorization header) | Returns current authenticated user's information including household name and ID. | `200` Success<br>`401` Missing/invalid token<br>`404` User not found<br>`500` Server error |

### User Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/users/` | None (requires Authorization header) | Retrieves array of all users in the system with their basic information (id, username, email, first name, last name, date created). | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/users/:id` | None (requires Authorization header) | Retrieves a specific user by ID with their basic information. | `200` Success<br>`401` Unauthorized<br>`404` User not found<br>`500` Server error |
| `GET` | `/api/users/household/members` | None (requires Authorization header) | Returns all members of the current user's household with their roles, invite code, and household information. Includes current user's role and identifies household creator. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/create` | `{ "name": "string" }` | Creates a new household with the specified name. Sets the creator as admin and generates a unique invite code. | `201` Created<br>`400` Missing household name<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/users/household/join` | `{ "inviteCode": "string" }` | Joins a household using the provided invite code. User is added as a member (not admin). Cannot join if already in a household. | `200` Success<br>`400` Missing invite code<br>`401` Unauthorized<br>`404` Invalid invite code<br>`409` Already in household<br>`500` Server error |
| `DELETE` | `/api/users/household/members/:memberId` | None (requires Authorization header) | Removes a member from the household. Admin only. Cannot remove self or household creator. | `200` Success<br>`400` Invalid member ID or cannot remove self<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |
| `PUT` | `/api/users/household/members/:memberId/role` | `{ "role": "admin" \| "member" }` | Updates a member's role between admin and member. Admin only. Cannot demote household creator. | `200` Success<br>`400` Invalid role or cannot demote creator<br>`401` Unauthorized<br>`403` Not admin<br>`404` Member not found<br>`500` Server error |

### Chores Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/chores/` | None (requires Authorization header) | Retrieves all chores for the user's household with their status, deadline, and assigned user. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/chores/` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | Creates a new chore assigned to a user in the household. Default status is "Pending". | `201` Created<br>`400` Missing title/assignedTo or invalid status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `GET` | `/api/chores/current-week` | None (requires Authorization header) | Returns chores assigned for the current week (Sunday to Saturday) based on due dates. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/chores/assignment-rules` | None (requires Authorization header) | Returns chore assignment rules for the household (currently returns empty array, reserved for future implementation). | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/chores/:id` | `{ "title": "string", "assignedTo": "string", "deadline": "YYYY-MM-DD" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional) }` | Updates an existing chore. Can change title, assigned user, deadline, or status. | `200` Success<br>`400` Missing title/assignedTo or invalid status<br>`401` Unauthorized<br>`404` Chore not found<br>`500` Server error |

### Bills Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/bills/` | None (requires Authorization header) | Retrieves all bills for the user's household with payment splits, showing who owes what and who has paid. Includes yourShare and yourPaid for the current user. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/bills/` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | Creates a new bill with equal splits among specified users. Automatically calculates each person's share. If paidBy is specified, marks that user as having paid. | `201` Created<br>`400` Missing required fields or invalid status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/bills/:id` | `{ "title": "string", "total": number, "split": ["username1", "username2"], "deadline": "YYYY-MM-DD", "paidBy": "string" (optional), "status": "Pending" \| "Overdue" \| "Paid" (optional) }` | Updates an existing bill and recalculates splits based on new total and split list. Can update title, total, split, deadline, paidBy, or status. | `200` Success<br>`400` Missing required fields or invalid status<br>`401` Unauthorized<br>`404` Bill not found<br>`500` Server error |
| `GET` | `/api/bills/summary` | None (requires Authorization header) | Returns summary statistics: total monthly bills (current month), amount owed by current user, and count of pending bills. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/bills/roommate-balances` | None (requires Authorization header) | Returns balance information for all roommates showing total owed, total paid, and current balance for each member. | `200` Success<br>`401` Unauthorized<br>`500` Server error |

### Tasks Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/tasks/` | None (requires Authorization header) | Retrieves all tasks for the user's household with their priority, status, assigned user, creator, and deadline information. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/tasks/` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | Creates a new task assigned to a user in the household. Default priority is "medium priority" and default status is "Pending". | `201` Created<br>`400` Missing title/assignedTo or invalid status/priority<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/tasks/:id` | `{ "title": "string", "assignedTo": "string", "description": "string" (optional), "priority": "low priority" \| "medium priority" \| "high priority" (optional), "status": "Pending" \| "In Progress" \| "Completed" (optional), "deadline": "YYYY-MM-DD" (optional) }` | Updates an existing task. Can change title, assigned user, description, priority, status, or deadline. | `200` Success<br>`400` Missing title/assignedTo or invalid status/priority<br>`401` Unauthorized<br>`404` Task not found<br>`500` Server error |

### Supplies Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/supplies/` | None (requires Authorization header, optional query: `?shared=true` or `?shared=false`) | Retrieves all supplies for the user's household. Can filter by shared status using query parameter. Personal items are filtered to current user when shared=false. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `GET` | `/api/supplies/summary` | None (requires Authorization header) | Returns counts of shared items and personal items (for current user) in the household. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/supplies/` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | Creates a new supply item. Tag determines if item is shared (Food/Household) or personal (Personal). Status can indicate expiration status. | `201` Created<br>`400` Missing required fields or invalid tag/status<br>`401` Unauthorized<br>`404` Household not found<br>`500` Server error |
| `PUT` | `/api/supplies/:id` | `{ "title": "string", "tag": "Food" \| "Household" \| "Personal", "addedBy": "string", "status": "Expiring Soon" \| "Expired" (optional), "purchaseDate": "YYYY-MM-DD" (optional), "expDate": "YYYY-MM-DD" (optional) }` | Updates an existing supply item. Can change title, tag, status, purchase date, or expiration date. | `200` Success<br>`400` Missing required fields or invalid tag/status<br>`401` Unauthorized<br>`404` Supply not found<br>`500` Server error |

### Agreements Endpoints

| Method | Route | Request Body | Description | Status Codes |
|--------|-------|--------------|-------------|--------------|
| `GET` | `/api/agreements/` | None (requires Authorization header) | Retrieves all agreements for the user's household with their title, description, creation date, last modification date, and who last modified them. | `200` Success<br>`401` Unauthorized<br>`500` Server error |
| `POST` | `/api/agreements/` | `{ "title": "string", "description": "string" (optional) }` | Creates a new agreement section. Sets the current user as the last modifier. | `201` Created<br>`400` Missing title<br>`401` Unauthorized<br>`500` Server error |
| `PUT` | `/api/agreements/:id` | `{ "title": "string", "description": "string" (optional) }` | Updates an existing agreement. Updates last_modified_by to current user and last_modified_at timestamp automatically. | `200` Success<br>`400` Missing title<br>`401` Unauthorized<br>`404` Agreement not found<br>`500` Server error |

---

## Database ER Diagram

![ER Diagram](frontend/src/static/img/erdiagram.png)

## Team Member Contributions

### Bryan Phillips
* Authentication system and database schema design
* Household management and role-based access control
* Chores API and dashboard implementation

### Ricky Rodriguez
* Bills and supplies management systems
* Database utilities and tasks API
* Payment tracking and statistics features

### Alyssa Kim
* Frontend JavaScript and dynamic data loading
* Agreements API and roommates management
* UI components and error handling

### Milestone Effort Contribution

| Bryan Phillips | Ricky Rodriguez | Alyssa Kim |
|----------------|-----------------|------------|
| 33%            | 33%             | 33%        |
