# Presentation Script - Alyssa Kim (~3 minutes)

## Introduction & UI Demo (3 minutes)

**Slide: Title Slide**
"Hello! I'm Alyssa Kim from Team O. We're presenting **CoNest: A Roommate Responsibility Tracker**."

**Slide: Problem & Audience**
"CoNest helps college students and young professionals manage shared household responsibilities. Instead of using spreadsheets or group chats, roommates can track bills, chores, tasks, and supplies in one centralized app."

**Switch to VM Demo**
"Let me show you the app running on our VM. [Navigate to public hostname]"

**Quick Demo Flow (1.5 minutes):**
1. **Login/Dashboard** - "Users log in and see their dashboard with household statistics."
2. **Navigate Pages** - "The app has 9 main pages: Chores, Bills, Supplies, Tasks, Agreements, and Roommates management."
3. **Create Item** - "Let me create a bill to show the interface. Notice the responsive design works on mobile and desktop."
4. **Show Responsive** - "The UI adapts to different screen sizes using Tailwind CSS."

**Code Discussion (30 seconds):**
**Open `frontend/src/static/js/common.js` - show fetchWithAuth**
"Our frontend uses vanilla JavaScript. This helper automatically adds JWT tokens to API requests, ensuring seamless authentication."

**Individual Contributions (1 minute):**
"I implemented all frontend JavaScript for dynamic data loading across all pages, built the agreements API and roommates management interface, created responsive UI components, developed the offline functionality UI with banners and sync indicators, implemented error handling, and configured the PWA manifest for installability."

**Transition**
"Now Bryan will discuss the backend architecture."

---

## Total Time: ~3 minutes
