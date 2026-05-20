import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, TaskStatus, Priority, Role } from '@/lib/types';

const ALLOWED: Record<TaskStatus, TaskStatus[]> = {
  todo: ['in_progress'],
  in_progress: ['in_review'],
  in_review: ['done'],
  done: ['in_progress'],
};

export function validateTransition(from: TaskStatus, to: TaskStatus) {
  if (!ALLOWED[from].includes(to)) throw new AppError(422, 'invalid_transition');
}

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

async function assertTaskScope(ctx: TenantContext, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true } });
  if (!task || task.project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return task;
}

export async function listTasks(ctx: TenantContext, projectId: string, status?: TaskStatus) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return prisma.task.findMany({
    where: { projectId, ...(status ? { status } : {}) },
    orderBy: { position: 'asc' },
  });
}

export async function createTask(
  ctx: TenantContext,
  projectId: string,
  data: { title: string; description?: string; priority: Priority; dueDate?: string; assigneeId?: string },
) {
  assertRole(ctx, 'owner', 'admin', 'member');
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');

  if (data.assigneeId) {
    const member = await prisma.workspaceMember.findFirst({
      where: { userId: data.assigneeId, workspaceId: ctx.workspaceId },
    });
    if (!member) throw new AppError(400, 'assignee_not_in_workspace');
  }

  const agg = await prisma.task.aggregate({ where: { projectId, status: 'todo' }, _max: { position: true } });
  const position = (agg._max.position ?? 0) + 1;
  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      priority: data.priority,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      assigneeId: data.assigneeId,
      projectId,
      status: 'todo',
      position,
    },
  });
  await prisma.activityLog.create({
    data: { taskId: task.id, actorId: ctx.userId, type: 'created', metadata: {} },
  });
  return task;
}

export async function getTask(ctx: TenantContext, taskId: string) {
  const task = await assertTaskScope(ctx, taskId);
  const [comments, activity] = await Promise.all([
    prisma.taskComment.findMany({
      where: { taskId, parentId: null },
      include: {
        author: { select: { id: true, name: true } },
        replies: { include: { author: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.activityLog.findMany({
      where: { taskId },
      include: { actor: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ]);
  return { ...task, comments, activity };
}

export async function updateTask(
  ctx: TenantContext,
  taskId: string,
  data: { title?: string; description?: string; status?: TaskStatus; priority?: Priority; dueDate?: string | null; assigneeId?: string | null },
) {
  assertRole(ctx, 'owner', 'admin', 'member');
  const task = await assertTaskScope(ctx, taskId);

  if (data.assigneeId) {
    const member = await prisma.workspaceMember.findFirst({
      where: { userId: data.assigneeId, workspaceId: ctx.workspaceId },
    });
    if (!member) throw new AppError(400, 'assignee_not_in_workspace');
  }

  if (data.status && data.status !== task.status) {
    validateTransition(task.status as TaskStatus, data.status);
    await prisma.activityLog.create({
      data: { taskId, actorId: ctx.userId, type: 'status_changed', metadata: { oldStatus: task.status, newStatus: data.status } },
    });
  }

  if ('assigneeId' in data) {
    if (data.assigneeId && data.assigneeId !== task.assigneeId) {
      await prisma.activityLog.create({
        data: { taskId, actorId: ctx.userId, type: 'assigned', metadata: { assigneeId: data.assigneeId } },
      });
    } else if (data.assigneeId === null && task.assigneeId) {
      await prisma.activityLog.create({
        data: { taskId, actorId: ctx.userId, type: 'unassigned', metadata: {} },
      });
    }
  }

  return prisma.task.update({
    where: { id: taskId },
    data: {
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      dueDate: data.dueDate === null ? null : data.dueDate ? new Date(data.dueDate) : undefined,
      assigneeId: data.assigneeId,
    },
  });
}

export async function deleteTask(ctx: TenantContext, taskId: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertTaskScope(ctx, taskId);
  return prisma.task.delete({ where: { id: taskId } });
}
