Build a project tracker. Linear-lite, single repo, must boot with
docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev.

Stack: Next.js 14 App Router, TypeScript strict, Prisma + Postgres,
Tailwind, jose for JWT, Zod, pg-boss for jobs, Vitest + Playwright.

Domain:
- Auth: signup/login/logout, refresh tokens (sliding 30d), password reset
  flow (email sent to console)
- Workspaces: a user can create one or join via invite link.
  Every resource below is scoped to a workspace.
- Roles per workspace: owner, admin, member, viewer.
- Projects belong to a workspace.
- Tasks belong to a project. Fields: title, description, status
  (todo|in_progress|in_review|done), assignee, priority (low|med|high),
  due date.
- Status transitions: todo → in_progress → in_review → done.
  done → in_progress allowed (reopen). No other backward transitions.
- Comments on tasks, threaded one level deep.
- Activity log per task: created, status_changed, assigned,
  unassigned, commented. Append-only.
- Background job: nightly digest of {unread comments, status changes}
  per user (job runs, sends mocked email).

API: REST under /api/v1. JSON envelope { data, error }.
UI: workspace switcher, project list, task board (kanban by status),
task detail panel.

Tests: at minimum, the state-machine enforcement, the authorization
checks (tenant isolation), and the digest job composition.

README with setup + a SECURITY.md noting how tenant isolation is enforced.