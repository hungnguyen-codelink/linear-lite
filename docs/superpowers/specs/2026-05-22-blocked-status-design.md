# Blocked Status — Design Spec

**Date:** 2026-05-22  
**Branch:** feat/brownfield-superpowers-sonnet  
**Approach:** Approach B — extend `updateTask`, store reason in ActivityLog metadata only (no DB migration)

---

## Summary

Add a `"blocked"` status to the task state machine. Any non-done task can be blocked. Only the assignee or a workspace admin/owner can block or unblock. Blocking requires a reason stored in the ActivityLog. The Kanban board gains a Blocked column.

The state machine type and `isValidTransition()` remain the sole legal gate for all status changes.

---

## 1. State Machine (`src/lib/types.ts`)

### Status union

```typescript
export type Status = "todo" | "in_progress" | "in_review" | "done" | "blocked";
```

### Valid transitions

```typescript
export const VALID_TRANSITIONS: Record<Status, Status[]> = {
  todo:        ["in_progress", "blocked"],
  in_progress: ["in_review",   "blocked"],
  in_review:   ["done",        "blocked"],
  done:        ["in_progress"],             // done → blocked forbidden
  blocked:     ["todo", "in_progress", "in_review"],
};
```

`isValidTransition()` is unchanged — it reads from `VALID_TRANSITIONS`.

**Unblock target:** Caller-specified. The kanban drag determines the destination column; the state machine validates it. No previous-status is stored on the Task model.

---

## 2. Validation (`src/modules/task/schemas.ts`)

Add to `updateTaskSchema`:

```typescript
status: z.enum(["todo", "in_progress", "in_review", "done", "blocked"]).optional(),
blockReason: z.string().min(1).optional(),
```

`blockReason` being present when `status === "blocked"` is enforced in the service layer (not Zod `.refine()`) to keep the schema focused on types.

---

## 3. Service Layer (`src/modules/task/service.ts`)

### Signature change

```typescript
data: {
  // ... existing fields ...
  blockReason?: string;
}
```

### Authorization helper (inline, at block/unblock check point)

```typescript
const isAssignee = task.assigneeId === ctx.userId;
const isAdmin = hasRole(ctx.role ?? "", "admin");
if (!isAssignee && !isAdmin) {
  throw new AppError(403, "Only the assignee or an admin can block or unblock tasks");
}
```

`hasRole` already implements `admin >= member` via `ROLE_HIERARCHY`, so `owner` satisfies this check too.

### Status-change branching (replaces the existing single `"status_changed"` block)

**Blocking** (`data.status === "blocked"`):
1. Validate `blockReason` present → `AppError(400, "blockReason is required when blocking a task")`
2. Authorization check (assignee or admin)
3. `isValidTransition()` fires (already present — no change)
4. Log: `type: "blocked"`, `metadata: { reason: blockReason, previousStatus: task.status }`

**Unblocking** (`task.status === "blocked"` and `data.status !== "blocked"`):
1. Authorization check (assignee or admin)
2. `isValidTransition()` fires as normal
3. Log: `type: "unblocked"`, `metadata: { newStatus: data.status }`

**All other status changes** (neither endpoint is `"blocked"`):
- Keep existing `type: "status_changed"` log

The three branches are mutually exclusive.

---

## 4. Kanban Board (`src/modules/task/components/KanbanBoard.tsx`)

### Column definition

```typescript
const COLUMNS = [
  { key: "todo",        label: "Todo" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review",   label: "In Review" },
  { key: "done",        label: "Done" },
  { key: "blocked",     label: "Blocked" },
];
```

### Blocked column styling

Header: `text-red-600`. Container background: `bg-red-50`. All other columns keep existing `bg-gray-100`.

### No "+" button on Blocked column

```tsx
{col.key !== "blocked" && (
  <button onClick={() => handleCreateTask(col.key)} ...>+</button>
)}
```

### Drag-to-Blocked prompt

In `handleDrop`, before calling the API:

```typescript
if (targetStatus === "blocked") {
  const reason = prompt("Reason for blocking:");
  if (!reason?.trim()) return;           // user cancelled or blank — abort drop
  body.blockReason = reason.trim();
}
```

This is consistent with the existing `prompt()` pattern in `handleCreateTask`.

Drag from Blocked to another column: no special handling — the target status flows through normally, `isValidTransition()` validates `blocked → target`.

---

## 5. Tests

### `src/modules/task/__tests__/state-machine.test.ts`

Add to `allStatuses`: `"blocked"`.

New valid transition pairs to assert `true`:
- `todo → blocked`
- `in_progress → blocked`
- `in_review → blocked`
- `blocked → todo`
- `blocked → in_progress`
- `blocked → in_review`

New invalid transition to assert `false`:
- `done → blocked`

Existing test cases are unchanged and continue to pass.

### `src/modules/task/__tests__/authorization.test.ts`

New cases:
- Block succeeds when actor is the assignee
- Block succeeds when actor has `admin` role
- Block fails (403) when actor is a non-assignee `member`
- Block fails (400) when `blockReason` is absent
- Unblock succeeds when actor is the assignee
- Unblock fails (403) when actor is a non-assignee `member`

---

## Files Changed

| File | Nature of change |
|---|---|
| `src/lib/types.ts` | Add `"blocked"` to `Status`, update `VALID_TRANSITIONS` |
| `src/modules/task/schemas.ts` | Add `"blocked"` to status enum, add `blockReason` field |
| `src/modules/task/service.ts` | Auth check, reason validation, two new activity log branches |
| `src/modules/task/components/KanbanBoard.tsx` | New column, blocked-prompt in drop handler, styling |
| `src/modules/task/__tests__/state-machine.test.ts` | New transition cases |
| `src/modules/task/__tests__/authorization.test.ts` | New block/unblock auth cases |

**No Prisma schema change. No migration. No new API routes.**

---

## Constraints Honored

- `isValidTransition()` is called for every status change, including block and unblock.
- No code path changes `task.status` without going through the service's transition gate.
- `blockReason` is required at the service layer for any transition to `"blocked"`.
- Authorization (assignee or admin) is enforced for both block and unblock at the service layer.
- Both block and unblock create an `ActivityLog` entry.
