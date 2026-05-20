# Security: Tenant Isolation

## How It Works

All workspace-scoped resources are protected by two layers:

### Layer 1 — Auth Middleware (`src/middleware.ts`)

Every request to `/api/v1/*` (except public auth routes) must carry a valid JWT in the `Authorization: Bearer <token>` header. The middleware:
1. Verifies the token using `jose` and the `JWT_ACCESS_SECRET`
2. Rejects invalid/expired tokens with `401 unauthorized`
3. Forwards the verified `userId` via the `x-user-id` request header

### Layer 2 — Tenant Context (`src/lib/auth-context.ts`)

Every workspace-scoped route calls `getTenantContext(req, slug)` which:
1. Reads `userId` from the verified `x-user-id` header
2. Queries `WorkspaceMember` for a row matching `(userId, workspace.slug)`
3. Returns `403 forbidden` if no membership row exists
4. Attaches `{ workspaceId, role }` to the context passed into service functions

### Layer 3 — Ownership Checks (service layer)

Service functions that access projects or tasks verify that the resource's `workspaceId` matches the context's `workspaceId`. Cross-workspace access returns `403 forbidden` even when the requester is authenticated.

## What This Prevents

- **Cross-tenant reads:** User in Workspace A cannot read tasks in Workspace B, even by guessing IDs
- **Cross-tenant writes:** Same isolation for PATCH and DELETE
- **Unauthenticated access:** All non-auth routes require a valid JWT
- **Privilege escalation:** Role checks are enforced in the service layer for every mutating action

## Token Lifecycle

- Access tokens: 15-minute expiry, HS256 signed
- Refresh tokens: 30-day sliding window, stored in the database; each refresh invalidates the previous token
- Refresh tokens are deleted on logout
