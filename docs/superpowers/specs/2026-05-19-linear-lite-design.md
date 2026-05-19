# Linear-lite Design Spec

## Overview

A project tracker (Linear-lite) in a single repo. Boots with:
```
docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

**Stack:** Next.js 14 App Router, TypeScript strict, Prisma + Postgres, Tailwind, jose for JWT, Zod, pg-boss for jobs, Vitest + Playwright.

## Codebase Structure

Feature-based modules under `src/modules/`, each with its own service, router, schemas, and components.

```
src/
├── modules/
│   ├── auth/        # service.ts, router.ts, components/, schemas.ts
│   ├── workspace/   # service.ts, router.ts, components/, schemas.ts
│   ├── project/     # service.ts, router.ts, components/, schemas.ts
│   ├── task/        # service.ts, router.ts, components/, schemas.ts
│   ├── comment/     # service.ts, router.ts, components/, schemas.ts
│   ├── activity/    # service.ts (read-only, append-only)
│   └── digest/      # job handler
├── lib/             # shared: prisma, jwt, email, error envelope
├── middleware.ts    # auth + tenant isolation
└── app/             # Next.js App Router pages + layout
```

## Data Model

```
User                    WorkspaceMember          Workspace
───                     ───────                  ───
id                      id                       id
email (unique)          userId                   name
passwordHash            workspaceId              slug (unique)
name                    role                     inviteToken
                        (owner|admin|           createdAt
RefreshToken             member|viewer)
───                     joinedAt
id
userId                  Project                  Task
token                   ───                      ───
expiresAt               id                       id
                        name                     title
PasswordResetToken      workspaceId              description
───                     slug                     status
id                                               (todo|in_progress
userId                  TaskComment               |in_review|done)
token                   ───                      priority (low|med|high)
expiresAt               id                       dueDate?
                        taskId                   projectId
                        authorId                 assigneeId?
                        body                     position
                        parentId?                createdAt
                                                 updatedAt

                        ActivityLog
                        ───
                        id
                        taskId
                        actorId
                        type (created|status_changed|assigned|unassigned|commented)
                        metadata (JSON: oldStatus, newStatus, commentId, etc.)
                        createdAt
```

Design notes:
- Workspace slug for URL routing (`/w/:slug/...`)
- Task position for kanban column ordering
- Activity metadata as JSON — flexible for different event types, append-only
- Parent ID on comments for single-level threading (null = top-level)
- Role on WorkspaceMember not User — role is per-workspace

## Roles & Permissions

| Action | Owner | Admin | Member | Viewer |
|--------|-------|-------|--------|--------|
| Manage workspace settings | Yes | Yes | No | No |
| Invite/remove users | Yes | Yes | No | No |
| Delete workspace | Yes | No | No | No |
| Create/edit/delete projects | Yes | Yes | Yes | No |
| Create/edit/delete tasks | Yes | Yes | Yes | No |
| Assign tasks | Yes | Yes | Yes | No |
| Comment | Yes | Yes | Yes | No |
| View all resources | Yes | Yes | Yes | Yes |

## API Design

All routes under `/api/v1`. All responses use envelope `{ data, error }`.

### Auth Routes
```
POST   /auth/signup              { email, password, name }
POST   /auth/login               { email, password }
POST   /auth/logout
POST   /auth/refresh             { refreshToken }
POST   /auth/forgot-password     { email }
POST   /auth/reset-password      { token, newPassword }
```

### Workspace Routes
```
GET    /workspaces                           # list user's workspaces
POST   /workspaces                           # create { name, slug }
GET    /workspaces/:slug                     # get workspace details
PATCH  /workspaces/:slug                     # update (owner/admin)
DELETE /workspaces/:slug                     # delete (owner only)
POST   /workspaces/:slug/invite-link         # generate/rotate invite link
POST   /workspaces/:slug/join                # join via invite token { token }
POST   /workspaces/:slug/members             # invite by email (owner/admin)
DELETE /workspaces/:slug/members/:userId     # remove member (owner/admin/self)
```

### Project Routes
```
GET    /workspaces/:slug/projects            # list projects
POST   /workspaces/:slug/projects            # create { name }
GET    /workspaces/:slug/projects/:projId    # get project
PATCH  /workspaces/:slug/projects/:projId    # update
DELETE /workspaces/:slug/projects/:projId    # delete
```

### Task Routes
```
GET    /projects/:projId/tasks               # list tasks (supports ?status= filter)
POST   /projects/:projId/tasks               # create { title, ... }
GET    /projects/:projId/tasks/:taskId       # get task (includes comments, activity)
PATCH  /projects/:projId/tasks/:taskId       # update (status transition validated)
DELETE /projects/:projId/tasks/:taskId       # delete
```

### Comment Routes
```
GET    /projects/:projId/tasks/:taskId/comments
POST   /projects/:projId/tasks/:taskId/comments  # body, parentId? for replies
```

## Status Transitions

```
todo → in_progress → in_review → done
done → in_progress (reopen)
```

No other backward transitions allowed. Enforced in task service via state machine.

## Authorization & Middleware

**Auth middleware** (applied to all `/api/v1/*` except auth routes):
- Extract JWT from `Authorization: Bearer <token>`
- Verify with jose, attach `{ userId }` to request context
- On expiry: return `401 { error: "unauthorized" }`

**Refresh token flow:**
- Access tokens valid for 15 minutes
- Refresh tokens valid for 30 days (sliding: each refresh issues a new pair)
- Refresh token stored in httpOnly cookie, access token in client memory

**Tenant isolation middleware** (applied to workspace-scoped routes):
- Resolve workspace slug from URL → workspace ID
- Verify user is a member of that workspace
- Reject non-members: `403 { error: "forbidden" }`
- Attach `{ role }` to request context

**Role checks** (in service layer):
- Each service function checks `ctx.role` against the required minimum
- DELETE workspace → owner only
- POST/PATCH/DELETE members → owner or admin (or self for leave)
- CRUD projects/tasks → member or higher
- Viewer → all read-only GETs

## Workspace Invitations

Two mechanisms:
1. **Invite link** — owner/admin generates/rotates a token. Anyone with the link joins as member. Simple, no email dependency.
2. **Email invite** — owner/admin invites by email. Invite details printed to console (per requirements). Could batch or send per invite.

## UI Layout

### Persistent Shell
```
┌────────────────────────────────────────────┐
│  Sidebar        │  Main Content Area       │
│  ───────        │                          │
│  Workspace      │  (project list or        │
│  Switcher       │   task board)            │
│  ───────        │                          │
│  Project List   │                          │
│  (grouped by    │                          │
│   project)      │                          │
│                 │                          │
│  [Settings]     │                          │
│  [Invite]       │                          │
└────────────────────────────────────────────┘
```

### Pages
1. **Workspace Dashboard** — landing page after selecting workspace. Shows project list with task counts. Create project button.
2. **Project Board** (`/w/:slug/p/:projectId`) — 4-column kanban (Todo, In Progress, In Review, Done). Draggable task cards showing title, priority badge, assignee avatar, due date. Click card to open side panel.
3. **Auth Pages** — `/login`, `/signup`, `/forgot-password`, `/reset-password`

### Task Detail Panel
- Slides in from the right, overlaying the board
- Contains: title, description, status dropdown, priority selector, assignee picker, due date input
- Inline activity timeline at the bottom
- Comments section with threaded replies (top-level + one level deep)
- Dismiss by clicking outside or pressing Esc

### Key Components
- `Sidebar` — workspace switcher dropdown, project nav list, invite button, settings link
- `KanbanBoard` — 4 columns, draggable cards with status transition validation
- `TaskCard` — compact card (title, priority badge, assignee, due date)
- `TaskDetailPanel` — right drawer, editable fields, activity feed, comments
- `CommentThread` — top-level comment + child replies, reply input

## Background Jobs

**Nightly digest job** (pg-boss):
- Runs daily
- Per user: collects unread comments and status changes since last digest
- Composes a summary, prints to console as mocked email
- Required test coverage: job composition correctness

## Testing

Minimum required test coverage:
- **State machine enforcement** — all valid + invalid status transitions
- **Authorization checks** — tenant isolation (cross-workspace access rejected)
- **Digest job composition** — correct aggregation of unread comments and status changes

Test runners: Vitest (unit/services) + Playwright (E2E for critical user flows).

## Delivery Checklist
- [ ] All API routes implemented
- [ ] All UI pages and components implemented
- [ ] README with setup instructions
- [ ] SECURITY.md documenting tenant isolation enforcement
- [ ] State machine tests pass
- [ ] Authorization/tenant isolation tests pass
- [ ] Digest job composition tests pass
- [ ] App boots via the one-liner: `docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev`