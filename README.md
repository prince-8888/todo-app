# Taskdesk: React + Node.js + MySQL To-Do app

```
todo-app/
├── backend/    Node.js + Express API (JWT auth, MySQL via mysql2)
└── frontend/   React (Vite) single-page app
```

## Features
- Sign up and log in (passwords hashed with bcrypt, sessions via JWT)
- Add, edit, delete and tick off tasks
- Priority (low / medium / high) and optional due date, overdue highlighting
- Filter (All / To do / Done), search, sort, "Clear completed"
- Every user only sees their own tasks

## Run it locally

You need Node.js 18+ and a running MySQL 8 server.

### 1. Backend
```bash
cd backend
cp .env.example .env        # then edit DB_PASSWORD and JWT_SECRET
npm install
npm run dev                 # API on http://localhost:5000
```
On startup the API creates the `todo_app` database and the `users` and `todos`
tables if they do not exist (`schema.sql` is there only for reference).

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```
Vite proxies `/api` to `http://localhost:5000`, so no extra config is needed.

## API

| Method | Path                       | Auth | Purpose                          |
|--------|----------------------------|------|----------------------------------|
| POST   | /api/auth/signup           | no   | Create account, returns token    |
| POST   | /api/auth/login            | no   | Log in, returns token            |
| GET    | /api/auth/me               | yes  | Current user                     |
| GET    | /api/todos                 | yes  | List your tasks                  |
| POST   | /api/todos                 | yes  | Add a task                       |
| PUT    | /api/todos/:id             | yes  | Edit a task (partial update)     |
| PATCH  | /api/todos/:id/toggle      | yes  | Mark done / not done             |
| DELETE | /api/todos/:id             | yes  | Delete a task                    |
| DELETE | /api/todos/completed       | yes  | Delete all completed tasks       |
| GET    | /api/health                | no   | Health check                     |

Send the token as `Authorization: Bearer <token>`.

## Notes for dockerising later

The project is already set up for it:
- **Backend config is all environment variables** (`DB_HOST`, `DB_PORT`, `DB_USER`,
  `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT`). In Compose, set
  `DB_HOST` to the MySQL service name.
- **The API waits for MySQL** (retries for about a minute) and creates its own
  tables, so you do not need an init script or a strict start order.
- **The frontend calls the relative path `/api`.** In production, build it
  (`npm run build`, output in `frontend/dist`), serve `dist` with nginx and proxy
  `/api` to the backend container. No API URL is baked into the build.
- `GET /api/health` can be used for container health checks.
