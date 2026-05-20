import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

async function assertTaskScope(ctx: TenantContext, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true } });
  if (!task || task.project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
}

export async function listComments(ctx: TenantContext, taskId: string) {
  await assertTaskScope(ctx, taskId);
  return prisma.taskComment.findMany({
    where: { taskId, parentId: null },
    include: {
      author: { select: { id: true, name: true } },
      replies: { include: { author: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createComment(ctx: TenantContext, taskId: string, body: string, parentId?: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertTaskScope(ctx, taskId);
  if (parentId) {
    const parent = await prisma.taskComment.findUnique({ where: { id: parentId } });
    if (!parent || parent.taskId !== taskId) throw new AppError(400, 'invalid_parent');
    if (parent.parentId) throw new AppError(400, 'max_thread_depth_exceeded');
  }
  const comment = await prisma.taskComment.create({ data: { taskId, authorId: ctx.userId, body, parentId } });
  await prisma.activityLog.create({
    data: { taskId, actorId: ctx.userId, type: 'commented', metadata: { commentId: comment.id } },
  });
  return comment;
}
