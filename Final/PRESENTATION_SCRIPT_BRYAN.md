# Presentation Script - Bryan Phillips (~3 minutes)

## Backend & Database (3 minutes)

**Transition from Alyssa**
"Thanks, Alyssa! Let me show you the backend architecture."

**Code Discussion: Database (45 seconds)**
**Open `database/db_schema/01_schema.sql`**
"Our database has 9 tables supporting household isolation. The `household_members` junction table links users to households with roles, ensuring users can only access their own household's data."

**Code Discussion: Authentication (45 seconds)**
**Open `api/src/middleware/auth.js`**
"This authentication middleware validates JWT tokens on every protected route. It extracts the token, verifies the signature, checks expiration, and attaches user info to the request."

**Open `api/src/routes/auth.js` - show login**
"On login, we hash passwords with bcrypt - never storing plaintext. We generate a JWT token with user info and household details."

**API Demo (30 seconds)**
**Show DevTools Network tab while creating a bill**
"When creating a bill, the backend validates the request, checks authentication, and automatically splits the bill equally among roommates. Notice the payment splits are calculated server-side."

**Individual Contributions (45 seconds):**
"I designed the complete database schema, developed the authentication system with JWT and bcrypt, implemented household management with invite codes and role-based access, built the chores API, created the dashboard, set up Docker containerization, and designed the offline queue architecture."

**Incomplete Features (15 seconds):**
"Some features not yet implemented: automatic chore assignment algorithm, push notifications, and real-time updates. These would enhance the app but aren't critical for core functionality."

**Transition**
"Now Ricky will demonstrate the PWA and offline features."

---

## Total Time: ~3 minutes
