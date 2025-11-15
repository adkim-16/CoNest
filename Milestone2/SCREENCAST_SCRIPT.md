# Milestone 2 Screencast Script
**Target: 5-10 minutes**

---

## 1. Introduction (30 seconds)
- "This is CoNest, a roommate management application for Milestone 2"
- "I'll demonstrate authentication, database integration, and dynamic frontend rendering"

---

## 2. User Account Creation & Login (1.5 minutes)

### Show Registration
- Navigate to registration page
- Fill form: username, email, password, first name, last name
- **Code:** Open `api/src/routes/auth.js` → Show registration endpoint
  - Highlight: bcrypt password hashing (line ~X)
  - Highlight: JWT token generation
- Submit → Show success message
- **Code:** Open `frontend/src/static/js/auth.js`
  - Show token storage in localStorage
  - Explain: "Tokens stored client-side for stateless authentication"

### Show Login
- Navigate to login page
- Login with credentials
- **Code:** Show `authenticateToken` middleware
  - Explain: "Validates JWT on every protected route"
  - Show how user info is extracted from token
- Show automatic redirect to dashboard

---

## 3. Dynamic Data Rendering (2.5 minutes)

### Dashboard - Multiple APIs
- Show dashboard with statistics
- **Code:** Open `frontend/src/static/js/dashboard.js`
  - Show `loadDashboardData()` function
  - Highlight: `Promise.all()` for parallel API calls
  - Explain: "Fetches chores, bills, tasks, and members simultaneously"
- Show real-time data: pending chores, outstanding bills, active tasks

### Tasks Page
- Navigate to tasks page
- Show tasks with different statuses (Pending, In Progress, Completed)
- **Code:** Open `api/src/routes/tasks.js`
  - Show SQL query with household filtering
  - Explain: "Household-based data isolation ensures security"
  - Show auto-migration code (if visible)
- **Code:** Open `frontend/src/static/js/tasks.js`
  - Show dynamic DOM manipulation
  - Show status filtering logic

### Bills Page
- Navigate to bills page
- Show bills with payment splits
- **Code:** Open `api/src/routes/bills.js`
  - Show bill splitting calculation
  - Explain: "Equal splits calculated automatically"
  - Show `bill_payments` relationship

### Roommates Page
- Navigate to roommates page
- Show household members with roles (Admin/Member)
- **Code:** Open `api/src/routes/users.js`
  - Show role-based access control
  - Explain: "Admin can manage members, regular members cannot"

---

## 4. Database Integration (1 minute)

### Schema Overview
- **Code:** Open `database/db_schema/01_schema.sql`
  - Show key tables: users, households, household_members
  - Explain foreign key relationships
- Show ER diagram in README

### Data Persistence Demo
- Create a new task/chore via API (or show existing data)
- Refresh page → Show data persists
- **Code:** Show INSERT query in API route

---

## 5. Design Decisions (1 minute)

### Household-Based Isolation
- **Code:** Show how `household_id` is retrieved
- Explain: "All queries filter by household - users can't access other households' data"

### JWT Authentication
- **Code:** Show token structure
- Explain: "Stateless authentication - no server-side sessions needed"

### Auto-Migration
- **Code:** Show auto-migration in tasks.js or agreements.js
- Explain: "Automatically adds missing columns for flexible development"

---

## 6. Status Report (1 minute)

### What's Complete ✅
- User authentication (JWT, bcrypt)
- Database integration (MariaDB, 9 tables)
- All 9 pages with dynamic data
- 30+ RESTful API endpoints
- Household management with roles
- Data isolation and security

### What's Pending ⏳
- Mobile responsive design
- Button implementations (add/edit forms)
- PWA capabilities
- Advanced features (notifications, chore rotation)

---

## Closing (30 seconds)
- "CoNest demonstrates proper authentication, database integration, and dynamic frontend rendering"
- "Core infrastructure is complete, remaining work focuses on UI enhancements"

---

## Quick Reference - Key Files to Show

**Backend:**
- `api/src/routes/auth.js` - Authentication
- `api/src/routes/tasks.js` - Tasks API with household filtering
- `api/src/routes/bills.js` - Bill splitting logic
- `api/src/routes/users.js` - Role-based access control
- `database/db_schema/01_schema.sql` - Database schema

**Frontend:**
- `frontend/src/static/js/auth.js` - Token management
- `frontend/src/static/js/dashboard.js` - Parallel API calls
- `frontend/src/static/js/tasks.js` - Dynamic rendering

**Documentation:**
- `README.md` - ER diagram

---

## Tips
- Keep browser DevTools Network tab open to show API calls
- Zoom in on code when explaining
- Speak clearly and at moderate pace
- Show actual data in the application, not just code

