# Linear-lite

A lightweight project tracker inspired by Linear.

## Setup

### Quick start (Docker)

Run everything (Postgres + app) in containers:

```bash
docker compose up --build
```

The app is then available at `http://localhost:3000`. On first start the
container runs `prisma db push` to sync the schema with the database.

### Local development

```bash
docker compose up -d postgres
pnpm install
pnpm prisma db push
pnpm dev
```

The dev server runs at `http://localhost:3000` and hot-reloads on changes.

## Stack

- Next.js 14 (App Router)
- TypeScript (strict)
- Prisma + PostgreSQL
- Tailwind CSS
- jose (JWT)
- Zod
- pg-boss (background jobs)

## Testing

```bash
# Unit tests (Vitest)
pnpm test

# E2E tests (Playwright)
pnpm test:e2e
```

## Background Jobs

The nightly digest worker can be started in a separate process:

```bash
pnpm tsx src/modules/digest/job.ts
```

It schedules a daily job (midnight) that aggregates each user's
unread comments and status changes since yesterday, then prints
the digest to console as a mocked email.

## API

REST API under `/api/v1`. All responses use JSON envelope `{ data, error }`.

### Auth
- `POST /api/v1/auth/signup` — Create account
- `POST /api/v1/auth/login` — Log in
- `POST /api/v1/auth/logout` — Log out
- `POST /api/v1/auth/refresh` — Refresh tokens
- `POST /api/v1/auth/forgot-password` — Request reset
- `POST /api/v1/auth/reset-password` — Reset password
- `GET /api/v1/auth/me` — Get current user

### Workspaces
- `GET /api/v1/workspaces` — List workspaces
- `POST /api/v1/workspaces` — Create workspace
- `GET /api/v1/workspaces/:slug` — Get workspace
- `PATCH /api/v1/workspaces/:slug` — Update workspace
- `DELETE /api/v1/workspaces/:slug` — Delete workspace
- `POST /api/v1/workspaces/:slug/invite-link` — Generate invite link
- `POST /api/v1/workspaces/:slug/join` — Join via invite token
- `POST /api/v1/workspaces/:slug/members` — Invite by email
- `DELETE /api/v1/workspaces/:slug/members/:userId` — Remove member

### Projects
- `GET /api/v1/workspaces/:slug/projects` — List projects
- `POST /api/v1/workspaces/:slug/projects` — Create project
- `GET /api/v1/workspaces/:slug/projects/:projId` — Get project
- `PATCH /api/v1/workspaces/:slug/projects/:projId` — Update project
- `DELETE /api/v1/workspaces/:slug/projects/:projId` — Delete project

### Tasks
- `GET /api/v1/projects/:projId/tasks` — List tasks (`?status=` filter)
- `POST /api/v1/projects/:projId/tasks` — Create task
- `GET /api/v1/projects/:projId/tasks/:taskId` — Get task (with comments + activity)
- `PATCH /api/v1/projects/:projId/tasks/:taskId` — Update task (status transition validated)
- `DELETE /api/v1/projects/:projId/tasks/:taskId` — Delete task

### Comments
- `GET /api/v1/projects/:projId/tasks/:taskId/comments` — List comments
- `POST /api/v1/projects/:projId/tasks/:taskId/comments` — Create comment (supports `parentId` for replies)
