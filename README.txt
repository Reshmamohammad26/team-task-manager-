========================================
  TEAM TASK MANAGER — TaskFlow
  Full-Stack Web Application
========================================

LIVE URL: https://your-frontend.vercel.app
GITHUB REPO: https://github.com/YOUR_USERNAME/team-task-manager
BACKEND API: https://your-backend.railway.app

========================================
  TECH STACK
========================================
Frontend  : React 18 + Vite, React Router v6, Axios
Backend   : Node.js + Express.js
Database  : PostgreSQL (hosted on Railway)
Auth      : JWT (jsonwebtoken) + bcryptjs
Deployment: Backend → Railway | Frontend → Vercel

========================================
  FEATURES
========================================

1. AUTHENTICATION
   - User Signup with role selection (Admin / Member)
   - JWT-based login with 7-day token expiry
   - Protected routes — redirects to login if unauthenticated
   - Auto token refresh via interceptors

2. ROLE-BASED ACCESS CONTROL (RBAC)
   Admin can:
     - Create, view, delete Projects
     - Add/remove members from projects
     - Create, assign, edit, delete Tasks
     - View all tasks across all projects
     - Access full dashboard with team stats

   Member can:
     - View projects they are added to
     - View tasks assigned to them
     - Update status of their assigned tasks only
     - View personal dashboard

3. PROJECT MANAGEMENT
   - Create projects with name + description
   - Add team members by selecting registered users
   - Remove members from project
   - View per-project task board (kanban-style by status)
   - Delete projects (cascades to tasks)

4. TASK MANAGEMENT
   - Create tasks with title, description, project, assignee, due date, status
   - Filter tasks by status or project
   - Edit all task fields (admin)
   - Update task status only (member)
   - Delete tasks (admin)
   - Auto-mark overdue tasks (past due_date)

5. DASHBOARD
   Admin Dashboard:
     - Total projects, tasks, members, overdue count
     - Task status breakdown with progress bars
     - Recent tasks list

   Member Dashboard:
     - Personal task count, overdue count, projects
     - Status breakdown of own tasks
     - Quick access to assigned tasks

========================================
  DATABASE SCHEMA
========================================

users
  - id, name, email, password_hash, role, created_at

projects
  - id, name, description, created_by (FK users), created_at

project_members
  - id, project_id (FK), user_id (FK) — UNIQUE pair

tasks
  - id, title, description, project_id (FK), assigned_to (FK),
    created_by (FK), status, due_date, created_at

========================================
  REST API ENDPOINTS
========================================

Auth:
  POST /api/auth/signup     — Register user
  POST /api/auth/login      — Login, returns JWT
  GET  /api/auth/me         — Get current user (auth)

Projects:
  GET    /api/projects              — List user's projects
  POST   /api/projects              — Create project (admin)
  GET    /api/projects/:id          — Project details + members
  DELETE /api/projects/:id          — Delete project (admin)
  POST   /api/projects/:id/members  — Add member (admin)
  DELETE /api/projects/:id/members/:uid — Remove member (admin)
  GET    /api/projects/:id/available-users — Users not in project

Tasks:
  GET    /api/tasks              — List tasks (filtered by project)
  POST   /api/tasks              — Create task (admin)
  PATCH  /api/tasks/:id          — Update task (admin: all; member: status only)
  DELETE /api/tasks/:id          — Delete task (admin)

Dashboard:
  GET /api/dashboard             — Aggregated stats for current user

Users:
  GET /api/users                 — List all users (admin)

========================================
  LOCAL SETUP INSTRUCTIONS
========================================

Prerequisites:
  - Node.js >= 18
  - PostgreSQL running locally

Step 1: Clone the repo
  git clone https://github.com/YOUR_USERNAME/team-task-manager
  cd team-task-manager

Step 2: Setup Backend
  cd backend
  npm install
  cp .env.example .env
  # Edit .env:
  #   DATABASE_URL=postgresql://postgres:password@localhost:5432/taskmanager
  #   JWT_SECRET=any_random_secret
  #   PORT=5000
  npm run dev
  # Tables are auto-created on first run

Step 3: Setup Frontend
  cd ../frontend
  npm install
  cp .env.example .env
  # Edit .env:
  #   VITE_API_URL=http://localhost:5000/api
  npm run dev
  # Visit http://localhost:5173

========================================
  DEPLOYMENT GUIDE
========================================

BACKEND → Railway:
  1. Push /backend to GitHub
  2. Go to railway.app → New Project → Deploy from GitHub
  3. Select the backend folder (or root if separate repo)
  4. Add PostgreSQL plugin inside Railway
  5. Set environment variables:
       DATABASE_URL = (auto-filled by Railway PostgreSQL plugin)
       JWT_SECRET = your_strong_random_secret
       PORT = 5000
       NODE_ENV = production
  6. Deploy — Railway gives you a live URL

FRONTEND → Vercel:
  1. Push /frontend to GitHub
  2. Go to vercel.com → New Project → Import repo
  3. Set environment variable:
       VITE_API_URL = https://your-backend.railway.app/api
  4. Deploy — Vercel gives you a live URL

========================================
  DEMO CREDENTIALS
========================================

Admin Account:
  Email:    admin@demo.com
  Password: admin123

Member Account:
  Email:    member@demo.com
  Password: member123

(Create these via /signup after deployment)

========================================
  DEMO VIDEO OUTLINE (2-5 min)
========================================
1. Show live URL in browser
2. Signup as Admin → auto-redirected to Dashboard
3. Create a Project → show project card
4. Open project → Add a Member
5. Create a Task → assign to member with due date
6. Logout → Login as Member
7. Show restricted nav (no create buttons)
8. Member updates task status
9. Show Dashboard stats update

========================================
  AUTHOR
========================================
Name  : Reshma Mohammad
Email : reshmamohammad2605@gmail.com
