# Linear-lite Design Spec

## Overview

A project tracker (Linear-lite) in a single repo. Boots with:
```
docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

**Stack:** Next.js 14 App Router, TypeScript strict, Prisma + Postgres, Tailwind, jose for JWT, Zod, pg-boss for jobs, Vitest + Playwright.

---

## Codebase Structure

Feature-based modules under `src/modules/` — each domain owns its own service, router, schemas, and components. Shared utilities in `src/lib/`. Next.js App Router pages in `src/app/`.

```
src/
├── app/
│   ├── (auth)/                    # login, signup, forgot-password pages
│   ├── (app)/                     # shell layout: sidebar + main content
│   │   └── w/[slug]/
│   │       ├── page.tsx           # workspace dashboard (project list)
│   │       └── p/[projId]/page.tsx  # kanban board
│   ├── api/v1/                    # REST route handlers (thin — delegate to routers)
│   └── layout.tsx
├── modules/
│   ├── auth/        # service.ts, router.ts, schemas.ts
│   ├── workspace/   # service.ts, router.ts, schemas.ts, components/
│   ├── project/     # service.ts, router.ts, schemas.ts
│   ├── task/        # service.ts, router.ts, schemas.ts, components/, __tests__/
│   ├── comment/     # service.ts, router.ts, schemas.ts, components/
│   ├── activity/    # service.ts (append-only reads)
│   └── digest/      # job.ts, service.ts, __tests__/
├── lib/
│   ├── prisma.ts    # singleton client
│   ├── jwt.ts       # sign/verify with jose
│   ├── password.ts  # bcrypt hash/compare
│   ├── email.ts     # console mock
│   ├── errors.ts    # typed error classes + envelope helper
│   └── types.ts     # shared TS types (Role, TaskStatus, etc.)
└── middleware.ts    # auth + tenant isolation
```

---

## Data Model

```prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  createdAt    DateTime @default(now())
}

model RefreshToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
}

model Workspace {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique
  inviteToken String?
  createdAt   DateTime @default(now())
}

model WorkspaceMember {
  id          String   @id @default(cuid())
  userId      String
  workspaceId String
  role        Role
  joinedAt    DateTime @default(now())
  @@unique([userId, workspaceId])
}

model Project {
  id          String   @id @default(cuid())
  name        String
  slug        String
  workspaceId String
  createdAt   DateTime @default(now())
}

model Task {
  id          String     @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(todo)
  priority    Priority   @default(med)
  position    Float      @default(0)
  dueDate     DateTime?
  projectId   String
  assigneeId  String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
}

model TaskComment {
  id        String   @id @default(cuid())
  taskId    String
  authorId  String
  body      String
  parentId  String?  // null = top-level; non-null = reply (one level deep)
  createdAt DateTime @default(now())
}

model ActivityLog {
  id        String       @id @default(cuid())
  taskId    String
  actorId   String
  type      ActivityType
  metadata  Json         // event-specific: { oldStatus, newStatus, commentId, assigneeId }
  createdAt DateTime     @default(now())
}

model DigestState {
  id         String   @id @default(cuid())
  userId     String   @unique
  lastSentAt DateTime @default(now())
}

enum Role        { owner admin member viewer }
enum TaskStatus  { todo in_progress in_review done }
enum Priority    { low med high }
enum ActivityType { created status_changed assigned unassigned commented }
```

**Key decisions:**
- `position` as float on Task enables cheap kanban reordering without renumbering all rows
- `parentId` on TaskComment enforces one-level threading in the service — replies cannot themselves have replies
- `ActivityLog.metadata` as JSON avoids separate event tables while keeping event-specific data queryable
- Role lives on `WorkspaceMember`, not `User` — a user can hold different roles across workspaces
- `DigestState` tracks last digest send time per user to scope the nightly aggregation window

---

## API Design

All routes under `/api/v1`. All responses use envelope `{ data, error }`.

### Auth (no auth middleware)
```
POST  /auth/signup              { email, password, name }
POST  /auth/login               { email, password }
POST  /auth/logout
POST  /auth/refresh             { refreshToken }
POST  /auth/forgot-password     { email }
POST  /auth/reset-password      { token, newPassword }
GET   /auth/me
```

### Workspaces (auth required)
```
GET    /workspaces
POST   /workspaces                           { name, slug }
GET    /workspaces/:slug
PATCH  /workspaces/:slug
DELETE /workspaces/:slug                     owner only
POST   /workspaces/:slug/invite-link         generate/rotate token
POST   /workspaces/:slug/join                { token }
GET    /workspaces/:slug/members
POST   /workspaces/:slug/members             { email }
DELETE /workspaces/:slug/members/:userId     owner/admin or self
```

### Projects (tenant-isolated)
```
GET    /workspaces/:slug/projects
POST   /workspaces/:slug/projects            { name }
GET    /workspaces/:slug/projects/:projId
PATCH  /workspaces/:slug/projects/:projId
DELETE /workspaces/:slug/projects/:projId
```

### Tasks (tenant-isolated)
```
GET    /projects/:projId/tasks               ?status= filter
POST   /projects/:projId/tasks               { title, description?, priority, dueDate? }
GET    /projects/:projId/tasks/:taskId       includes comments + activity
PATCH  /projects/:projId/tasks/:taskId       status transitions validated
DELETE /projects/:projId/tasks/:taskId
```

### Comments (tenant-isolated)
```
GET    /projects/:projId/tasks/:taskId/comments
POST   /projects/:projId/tasks/:taskId/comments  { body, parentId? }
```

---

## Authorization & Middleware

### Auth middleware (`middleware.ts`)
Applied to all `/api/v1/*` except auth routes:
1. Extract JWT from `Authorization: Bearer <token>`, verify with jose
2. Attach `{ userId }` to request context via custom request header
3. Return `401 { error: "unauthorized" }` on missing/invalid/expired token

### Token lifecycle
- Access token: 15-min JWT, carried in `Authorization` header by client
- Refresh token: 30-day sliding window, stored in httpOnly cookie
- Each `/auth/refresh` issues a new token pair; old refresh token is invalidated

### Tenant isolation (workspace-scoped routes)
1. Resolve workspace slug from URL → query `WorkspaceMember`
2. Non-member → `403 { error: "forbidden" }`
3. Attach `{ workspaceId, role }` to context for downstream service calls

### Role enforcement (service layer)
| Action | Minimum role |
|--------|-------------|
| View any resource | viewer |
| Create/edit/delete projects & tasks | member |
| Comment | member |
| Invite/remove members | admin |
| Manage workspace settings | admin |
| Delete workspace | owner |

---

## Status Machine

Enforced in task service — invalid transitions return `422 { error: "invalid_transition" }`.

```
todo → in_progress → in_review → done
done → in_progress  (reopen)
```

All other backward transitions are rejected.

---

## UI Layout

### Persistent shell (`(app)/layout.tsx`)
```
┌──────────────┬─────────────────────────────┐
│   Sidebar    │        Main Content         │
│  ──────────  │                             │
│  Workspace   │  (workspace dashboard or    │
│  Switcher    │   kanban board)             │
│  ──────────  │                             │
│  Projects    │                             │
│  (nav list)  │                             │
│              │                             │
│  [Invite]    │                             │
└──────────────┴─────────────────────────────┘
```

### Pages
- `/login`, `/signup`, `/forgot-password` — auth forms, no shell
- `/w/[slug]` — workspace dashboard: project cards with task counts, "New Project" button
- `/w/[slug]/p/[projId]` — 4-column kanban board

### Components
- **`Sidebar`** — workspace switcher dropdown, project nav list, invite button
- **`KanbanBoard`** — 4 columns (Todo | In Progress | In Review | Done), click column header to create task
- **`TaskCard`** — title, priority badge, assignee initials, due date chip
- **`TaskDetailPanel`** — right drawer on card click: editable title, description, status dropdown, priority selector, assignee picker, due date input; activity timeline; comment thread
- **`CommentThread`** — top-level comments with inline reply input; replies rendered nested one level

---

## Background Jobs

**Nightly digest** (pg-boss):
- Scheduled daily
- Per user: query `ActivityLog` and `TaskComment` with `createdAt > DigestState.lastSentAt`
- Compose summary: unread comments (with task title + author) + status changes (task title, old → new)
- `console.log` the composed email (mocked send)
- Update `DigestState.lastSentAt = now()`

---

## Testing

Minimum required coverage (Vitest):

| Test | What it verifies |
|------|-----------------|
| State machine | All valid transitions pass; all invalid backward transitions throw |
| Authorization | Cross-workspace task access rejected; role-based action enforcement |
| Digest job | Correct aggregation of comments + status changes within the window |

Playwright E2E covers the critical auth flow (signup → login → workspace → board).

---

## Delivery Checklist
- [ ] All API routes implemented and returning `{ data, error }` envelope
- [ ] Prisma schema + initial migration
- [ ] Auth with sliding refresh tokens
- [ ] Workspace invite link + email invite (console)
- [ ] Status machine with all transitions enforced
- [ ] Activity log appended on task events
- [ ] Nightly digest job via pg-boss
- [ ] Kanban board UI with task detail panel
- [ ] State machine tests pass
- [ ] Authorization/tenant isolation tests pass
- [ ] Digest job composition tests pass
- [ ] README with setup instructions
- [ ] SECURITY.md documenting tenant isolation
- [ ] App boots via: `docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev`
