# Blocked Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `"blocked"` status to the task state machine with assignee/admin-only authorization, required reason, activity logging, and a new Kanban column.

**Architecture:** Extend the existing state machine in `src/lib/types.ts` with the new status and transitions, add a `canBlockOrUnblock` pure helper for authorization, extend `updateTask` in the service with three mutually exclusive activity-log branches (blocking, unblocking, regular change), and update the Kanban board to show a styled Blocked column with a drag-to-block prompt. No DB migration required — `blockReason` is stored only in `ActivityLog.metadata`.

**Tech Stack:** TypeScript, Next.js App Router, Prisma, Zod, Vitest, Tailwind CSS

---

## File Map

| File | Change |
|---|---|
| `src/lib/types.ts` | Add `"blocked"` to `Status`, update `VALID_TRANSITIONS`, add `canBlockOrUnblock` helper |
| `src/modules/task/schemas.ts` | Add `"blocked"` to status enum, add `blockReason` field |
| `src/modules/task/service.ts` | Add `blockReason` param, auth checks, three activity-log branches |
| `src/modules/task/components/KanbanBoard.tsx` | New Blocked column, drag-to-blocked prompt, conditional + button, red styling |
| `src/modules/task/__tests__/state-machine.test.ts` | New blocked transition cases |
| `src/modules/task/__tests__/authorization.test.ts` | New `canBlockOrUnblock` tests |

---

## Task 1: State machine — failing tests

**Files:**
- Modify: `src/modules/task/__tests__/state-machine.test.ts`

- [ ] **Step 1: Add `"blocked"` to `allStatuses` and new test cases**

Open `src/modules/task/__tests__/state-machine.test.ts`. Replace line 12:

```typescript
const allStatuses: Status[] = ["todo", "in_progress", "in_review", "done", "blocked"];
```

Then add a new `describe` block at the end of the file (before the closing `}`):

```typescript
  describe("blocked status", () => {
    it("allows non-done statuses to transition to blocked", () => {
      expect(isValidTransition("todo", "blocked")).toBe(true);
      expect(isValidTransition("in_progress", "blocked")).toBe(true);
      expect(isValidTransition("in_review", "blocked")).toBe(true);
    });

    it("forbids done from transitioning to blocked", () => {
      expect(isValidTransition("done", "blocked")).toBe(false);
    });

    it("allows blocked to transition to any non-done status", () => {
      expect(isValidTransition("blocked", "todo")).toBe(true);
      expect(isValidTransition("blocked", "in_progress")).toBe(true);
      expect(isValidTransition("blocked", "in_review")).toBe(true);
    });

    it("forbids blocked from transitioning to done", () => {
      expect(isValidTransition("blocked", "done")).toBe(false);
    });

    it("rejects blocked → blocked same-status transition", () => {
      expect(isValidTransition("blocked", "blocked")).toBe(false);
    });
  });
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx vitest run src/modules/task/__tests__/state-machine.test.ts
```

Expected: several FAIL with `"blocked" is not assignable to type Status` or assertion errors.

---

## Task 2: State machine — implementation

**Files:**
- Modify: `src/lib/types.ts`

- [ ] **Step 1: Update `Status`, `VALID_TRANSITIONS`, and add `canBlockOrUnblock`**

Replace the entire `Status` section in `src/lib/types.ts` (currently lines 20–31):

```typescript
export type Status = "todo" | "in_progress" | "in_review" | "done" | "blocked";

export const VALID_TRANSITIONS: Record<Status, Status[]> = {
  todo:        ["in_progress", "blocked"],
  in_progress: ["in_review",   "blocked"],
  in_review:   ["done",        "blocked"],
  done:        ["in_progress"],
  blocked:     ["todo", "in_progress", "in_review"],
};

export function isValidTransition(from: Status, to: Status): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canBlockOrUnblock(
  actorId: string,
  actorRole: string | undefined,
  assigneeId: string | null | undefined,
): boolean {
  return assigneeId === actorId || hasRole(actorRole ?? "", "admin");
}
```

- [ ] **Step 2: Run tests to confirm they pass**

```bash
npx vitest run src/modules/task/__tests__/state-machine.test.ts
```

Expected: all PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts src/modules/task/__tests__/state-machine.test.ts
git commit -m "feat: add blocked status to state machine"
```

---

## Task 3: Auth helper — failing tests

**Files:**
- Modify: `src/modules/task/__tests__/authorization.test.ts`

- [ ] **Step 1: Add `canBlockOrUnblock` import and test cases**

In `src/modules/task/__tests__/authorization.test.ts`, update the import on line 2:

```typescript
import { hasRole, ROLE_HIERARCHY, canBlockOrUnblock } from "@/lib/types";
```

Then add a new `describe` block at the end of the file (after the last `});`):

```typescript
describe("canBlockOrUnblock", () => {
  it("allows the assignee regardless of role", () => {
    expect(canBlockOrUnblock("user-1", "member", "user-1")).toBe(true);
  });

  it("allows admin even when not the assignee", () => {
    expect(canBlockOrUnblock("admin-1", "admin", "other-user")).toBe(true);
  });

  it("allows owner even when not the assignee", () => {
    expect(canBlockOrUnblock("owner-1", "owner", null)).toBe(true);
  });

  it("denies a member who is not the assignee", () => {
    expect(canBlockOrUnblock("user-2", "member", "user-1")).toBe(false);
  });

  it("denies when task has no assignee and actor is a member", () => {
    expect(canBlockOrUnblock("user-1", "member", null)).toBe(false);
  });

  it("denies when actor role is undefined", () => {
    expect(canBlockOrUnblock("user-1", undefined, "other-user")).toBe(false);
  });
});
```

- [ ] **Step 2: Run to confirm they pass**

`canBlockOrUnblock` was added to `src/lib/types.ts` in Task 2, so these tests should pass immediately.

```bash
npx vitest run src/modules/task/__tests__/authorization.test.ts
```

Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add src/modules/task/__tests__/authorization.test.ts
git commit -m "test: add canBlockOrUnblock auth helper tests"
```

---

## Task 4: Schema update

**Files:**
- Modify: `src/modules/task/schemas.ts`

No Zod test needed — the schema is validated end-to-end by the service tests and the type system.

- [ ] **Step 1: Add `"blocked"` and `blockReason` to `updateTaskSchema`**

Replace the full contents of `src/modules/task/schemas.ts`:

```typescript
import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  priority: z.enum(["low", "med", "high"]).optional(),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "in_review", "done", "blocked"]).optional(),
  priority: z.enum(["low", "med", "high"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  blockReason: z.string().min(1).optional(),
});
```

- [ ] **Step 2: Confirm TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/modules/task/schemas.ts
git commit -m "feat: add blocked to task schema with blockReason field"
```

---

## Task 5: Service — extend updateTask

**Files:**
- Modify: `src/modules/task/service.ts`

- [ ] **Step 1: Update import to include `canBlockOrUnblock`**

In `src/modules/task/service.ts`, replace line 3:

```typescript
import { hasRole, RequestContext, Status, isValidTransition, canBlockOrUnblock } from "@/lib/types";
```

- [ ] **Step 2: Add `blockReason` to `updateTask` data parameter**

In `updateTask` (around line 133), update the `data` parameter type:

```typescript
  data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string | null;
    assigneeId?: string | null;
    blockReason?: string;
  },
```

- [ ] **Step 3: Replace the status-change block with three-branch logic**

Find and replace the entire status-change block (currently lines 158–175):

```typescript
  // Validate status transition (state machine)
  if (data.status && data.status !== task.status) {
    if (!isValidTransition(task.status as Status, data.status as Status)) {
      throw new AppError(
        400,
        `Invalid status transition: ${task.status} → ${data.status}`,
      );
    }

    if (data.status === "blocked") {
      if (!data.blockReason) {
        throw new AppError(400, "blockReason is required when blocking a task");
      }
      if (!canBlockOrUnblock(ctx.userId, ctx.role, task.assigneeId)) {
        throw new AppError(403, "Only the assignee or an admin can block or unblock tasks");
      }
      await prisma.activityLog.create({
        data: {
          taskId: task.id,
          actorId: ctx.userId,
          type: "blocked",
          metadata: { reason: data.blockReason, previousStatus: task.status },
        },
      });
    } else if (task.status === "blocked") {
      if (!canBlockOrUnblock(ctx.userId, ctx.role, task.assigneeId)) {
        throw new AppError(403, "Only the assignee or an admin can block or unblock tasks");
      }
      await prisma.activityLog.create({
        data: {
          taskId: task.id,
          actorId: ctx.userId,
          type: "unblocked",
          metadata: { newStatus: data.status },
        },
      });
    } else {
      await prisma.activityLog.create({
        data: {
          taskId: task.id,
          actorId: ctx.userId,
          type: "status_changed",
          metadata: { oldStatus: task.status, newStatus: data.status },
        },
      });
    }
  }
```

- [ ] **Step 4: Confirm TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Run all tests**

```bash
npx vitest run
```

Expected: all PASS.

- [ ] **Step 6: Commit**

```bash
git add src/modules/task/service.ts
git commit -m "feat: enforce block/unblock auth and reason in updateTask"
```

---

## Task 6: Kanban board — Blocked column

**Files:**
- Modify: `src/modules/task/components/KanbanBoard.tsx`

- [ ] **Step 1: Add `"blocked"` to `COLUMNS`**

Replace lines 16–21 in `src/modules/task/components/KanbanBoard.tsx`:

```typescript
const COLUMNS = [
  { key: "todo",        label: "Todo" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review",   label: "In Review" },
  { key: "done",        label: "Done" },
  { key: "blocked",     label: "Blocked" },
];
```

- [ ] **Step 2: Update `handleDrop` to prompt for reason when dropping to Blocked**

Replace the `handleDrop` function (lines 44–59):

```typescript
  function handleDrop(e: React.DragEvent, targetStatus: string) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    let blockReason: string | undefined;
    if (targetStatus === "blocked") {
      const reason = prompt("Reason for blocking:");
      if (!reason?.trim()) return;
      blockReason = reason.trim();
    }

    api(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: targetStatus,
        ...(blockReason ? { blockReason } : {}),
      }),
    }).then((res) => {
      if (res.error) {
        alert(res.error);
      }
      loadTasks();
    });
  }
```

- [ ] **Step 3: Apply Blocked column styling and remove "+" button from Blocked**

Replace the column `<div>` and its header (lines 78–97) with:

```tsx
          <div
            key={col.key}
            className={`flex w-72 shrink-0 flex-col rounded-lg ${
              col.key === "blocked" ? "bg-red-50" : "bg-gray-100"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, col.key)}
          >
            <div className="flex items-center justify-between px-3 py-2">
              <h3
                className={`text-sm font-semibold ${
                  col.key === "blocked" ? "text-red-600" : "text-gray-600"
                }`}
              >
                {col.label}
                <span className="ml-2 text-xs text-gray-400">
                  {columnTasks.length}
                </span>
              </h3>
              {col.key !== "blocked" && (
                <button
                  onClick={() => handleCreateTask(col.key)}
                  className="text-lg text-gray-400 hover:text-gray-600"
                >
                  +
                </button>
              )}
            </div>
```

- [ ] **Step 4: Confirm TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Run all tests**

```bash
npx vitest run
```

Expected: all PASS.

- [ ] **Step 6: Commit**

```bash
git add src/modules/task/components/KanbanBoard.tsx
git commit -m "feat: add Blocked column to Kanban board"
```

---

## Final verification

- [ ] **Run full test suite**

```bash
npx vitest run
```

Expected: all PASS, no skipped tests.

- [ ] **Build check**

```bash
npm run build
```

Expected: build succeeds with no type errors.
