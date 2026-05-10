# Team Task Manager

A full-stack team task manager built with **Next.js + Tailwind + shadcn/ui** (frontend), **Express + Prisma** (backend), **PostgreSQL** (database), and **JWT** auth (access + refresh tokens).

## Features

- Email/password **signup, login, logout, token refresh**
- **Projects + team membership** with per-project roles
- **Tasks** with status (TODO / IN_PROGRESS / DONE), priority, due dates, assignees
- **Role-based access control**
  - Global roles: `ADMIN`, `MEMBER`
  - Project roles: `ADMIN`, `MEMBER`
  - Admins can manage all projects & users
  - Project admins manage their project & tasks
  - Project members can create tasks, edit tasks they created or are assigned to, and update task status
- **In-app notifications** (assigned, status changed, project invited)
- **Dashboard** with stats: projects, by-status counts, overdue, recent activity, your open tasks
- REST API with **Zod validation** at every input
- Seed data with **demo users**

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind, shadcn-style UI |
| Backend | Node.js, Express, TypeScript |
| DB | PostgreSQL via Prisma |
| Auth | JWT (access + refresh), bcryptjs password hashing |
| Tests | Jest + Supertest |

## Quick start

You need Node 18+. Postgres can come from either **Neon** (recommended, hosted) or local Docker.

```bash
# 1) Install deps (hoisted via npm workspaces)
npm install

# 2) Configure env
cp server/.env.example server/.env
cp client/.env.example client/.env.local
#   Then edit server/.env — see "Database" below for Neon vs local.

# 3) Generate Prisma client, migrate, seed
npm --workspace server run prisma:generate
npm --workspace server run prisma:migrate
npm --workspace server run prisma:seed

# 4) Start both services
npm run dev
```

Then open <http://localhost:3000>.

### Database

**Option A — Neon (recommended)**

1. Create a project at <https://neon.tech>.
2. Copy both connection strings from the dashboard:
   - The **pooled** one (host has `-pooler`) → `DATABASE_URL`
   - The **direct** one → `DIRECT_URL`
3. Paste them into `server/.env`:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
   DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```

   The Prisma schema uses `directUrl` for migrations and the pooled `url` at runtime.

**Option B — Local Postgres via Docker**

```bash
npm run db:up    # spins up postgres:16 on :5432
```

Set just `DATABASE_URL` (leave `DIRECT_URL` commented):

```env
DATABASE_URL="postgresql://ttm:ttm@localhost:5432/ttm?schema=public"
```

### Demo credentials (after seeding)

| Email | Role | Password |
| --- | --- | --- |
| admin@demo.com | global ADMIN | password123 |
| alice@demo.com | MEMBER (project admin of "Internal Tooling") | password123 |
| bob@demo.com | MEMBER | password123 |

## Project layout

```
.
├── docker-compose.yml          # Postgres
├── package.json                # workspace scripts (dev, db:*, test)
├── client/                     # Next.js frontend
│   └── src/
│       ├── app/                # /login, /signup, /, /projects, /projects/[id], /admin
│       ├── components/         # Header, ProtectedRoute, ui/* (shadcn-style)
│       └── lib/                # api client, auth context, types
└── server/                     # Express backend
    ├── prisma/                 # schema + seed
    └── src/
        ├── app.ts              # express app factory
        ├── index.ts            # entry point
        ├── lib/                # prisma, jwt, errors, notify
        ├── middleware/         # auth, rbac, validate, error
        └── routes/             # auth, users, projects, tasks, notifications, dashboard
```

## REST API (summary)

All responses are JSON. Authed routes expect `Authorization: Bearer <accessToken>`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/signup` | `{email, password, name}` |
| POST | `/api/auth/login` | `{email, password}` |
| POST | `/api/auth/refresh` | `{refreshToken}` (rotates) |
| POST | `/api/auth/logout` | `{refreshToken}` (revokes) |
| GET | `/api/users/me` | Current user |
| GET | `/api/users` | List users (for assigning) |
| PATCH | `/api/users/:id/role` | Global admin only |
| GET | `/api/projects` | My projects |
| POST | `/api/projects` | Create project (you become project admin) |
| GET | `/api/projects/:id` | Project + members + your role |
| PATCH | `/api/projects/:id` | Project admin only |
| DELETE | `/api/projects/:id` | Project admin only |
| POST | `/api/projects/:id/members` | Add member (admin only) |
| PATCH | `/api/projects/:id/members/:userId` | Change role (admin only) |
| DELETE | `/api/projects/:id/members/:userId` | Remove member (admin only) |
| GET | `/api/projects/:projectId/tasks` | Filters: `status`, `priority`, `assigneeId`, `mine`, `overdue` |
| POST | `/api/projects/:projectId/tasks` | Create task |
| GET | `/api/tasks/:id` | Single task |
| PATCH | `/api/tasks/:id` | Update (RBAC enforced) |
| DELETE | `/api/tasks/:id` | Delete (admin or creator) |
| GET | `/api/notifications` | Recent 50 + unread count |
| POST | `/api/notifications/:id/read` | Mark one read |
| POST | `/api/notifications/read-all` | Mark all read |
| GET | `/api/dashboard` | Aggregated dashboard data |

## Tests

```bash
npm test
```

Smoke tests cover signup/login/refresh and project/task validation + access control.

## Notes & limitations

- Refresh tokens are stored hashed in DB and rotated on every refresh.
- Notifications are polled every 20 seconds from the header. (Easy upgrade: Server-Sent Events.)
- Email is intentionally **not** wired up — only in-app notifications, per spec.
