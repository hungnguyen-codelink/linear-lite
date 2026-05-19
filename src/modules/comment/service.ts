import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext } from "@/lib/types";

export async function listComments(
  ctx: RequestContext,
  projId: string,
  taskId: string,
) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "viewer")) {
    throw new AppError(403, "Insufficient permissions");
  }

  return prisma.taskComment.findMany({
    where: { taskId, parentId: null },
    include: {
      author: { select: { id: true, name: true } },
      replies: {
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function createComment(
  ctx: RequestContext,
  projId: string,
  taskId: string,
  body: string,
  parentId?: string,
) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new AppError(404, "Task not found");

  // If parentId is provided, it must be a top-level comment (no nesting beyond 1 level)
  if (parentId) {
    const parent = await prisma.taskComment.findUnique({
      where: { id: parentId },
    });
    if (!parent) throw new AppError(404, "Parent comment not found");
    if (parent.parentId) {
      throw new AppError(400, "Cannot nest replies deeper than one level");
    }
  }

  const comment = await prisma.taskComment.create({
    data: { taskId, authorId: ctx.userId, body, parentId: parentId ?? null },
    include: {
      author: { select: { id: true, name: true } },
    },
  });

  await prisma.activityLog.create({
    data: {
      taskId,
      actorId: ctx.userId,
      type: "commented",
      metadata: { commentId: comment.id },
    },
  });

  return comment;
}