# Security

## Tenant Isolation

All resources (workspaces, projects, tasks, comments) are scoped to a workspace.
Tenant isolation is enforced through several layers:

1. **Middleware** (`src/middleware.ts`) — Every request to a workspace-scoped
   route (`/api/v1/workspaces/:slug/*`) resolves the workspace slug to an ID
   and verifies the authenticated user is a member of that workspace.
   Non-members receive a `403 Forbidden` response before any handler runs.
   The resolved `workspaceId` and `role` are attached to the request context,
   so handlers never read these values from user input.

2. **Service-layer role checks** — Each service function calls a `requireRole`
   helper that verifies the user's role meets the minimum needed for the
   operation:
   - Read-only endpoints: `viewer` or higher
   - Project/task/comment mutations: `member` or higher
   - Workspace settings, invites, member management: `admin` or higher
   - Workspace deletion: `owner` only

3. **Scoped database queries** — All Prisma queries filter by the
   `workspaceId` from the request context, never from user input. For
   nested resources (tasks under projects, comments under tasks), the
   service verifies the parent belongs to the current workspace before
   touching the child. Cross-workspace data access is impossible because
   the workspace ID is resolved server-side from the authenticated
   context.

## Authentication

- Passwords hashed with bcrypt (10 rounds)
- JWT access tokens (15 min expiry) signed with HS256
- Refresh tokens (30 day sliding expiry) stored server-side in the
  database; each refresh issues a new token pair and invalidates the
  previous refresh token
- Password reset tokens are random 32-byte hex strings, expire after
  1 hour, and are single-use

## Status Transition State Machine

Task status transitions follow a strict state machine enforced server-side
in `src/modules/task/service.ts`:

- `todo → in_progress → in_review → done`
- `done → in_progress` (reopen only)
- All other transitions (including same-status and backward jumps) are rejected
  with `400 Bad Request`

This prevents clients from skipping review steps or moving tasks backwards
in unexpected ways.

## Append-Only Activity Log

Every task mutation (creation, status change, assignment, comment) writes
to `ActivityLog`. The log is append-only — no UPDATE or DELETE operations
are exposed at the service or API layer. This provides a tamper-evident
audit trail of who did what to each task.
