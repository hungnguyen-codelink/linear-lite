import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext, Status, isValidTransition, canBlockOrUnblock } from "@/lib/types";

function requireRole(ctx: RequestContext) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listTasks(
  ctx: RequestContext,
  projId: string,
  statusFilter?: string,
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const tasks = await prisma.task.findMany({
    where: {
      projectId: projId,
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
    orderBy: { position: "asc" },
  });

  return tasks;
}

export async function createTask(
  ctx: RequestContext,
  projId: string,
  data: {
    title: string;
    description?: string;
    priority?: string;
    dueDate?: string;
    assigneeId?: string;
  },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const maxPos = await prisma.task.findFirst({
    where: { projectId: projId, status: "todo" },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description ?? "",
      priority: data.priority ?? "med",
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      assigneeId: data.assigneeId ?? null,
      projectId: projId,
      position: (maxPos?.position ?? -1) + 1,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
  });

  await prisma.activityLog.create({
    data: {
      taskId: task.id,
      actorId: ctx.userId,
      type: "created",
      metadata: {},
    },
  });

  if (data.assigneeId) {
    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        actorId: ctx.userId,
        type: "assigned",
        metadata: { assigneeId: data.assigneeId },
      },
    });
  }

  return task;
}

export async function getTask(ctx: RequestContext, projId: string, taskId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      comments: {
        include: {
          author: { select: { id: true, name: true } },
          replies: {
            include: { author: { select: { id: true, name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        where: { parentId: null },
        orderBy: { createdAt: "asc" },
      },
      activities: {
        include: { actor: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!task) throw new AppError(404, "Task not found");

  return task;
}

export async function updateTask(
  ctx: RequestContext,
  projId: string,
  taskId: string,
  data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string | null;
    assigneeId?: string | null;
    blockReason?: string;
  },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
  });
  if (!task) throw new AppError(404, "Task not found");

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

  // Detect assignee changes
  if (data.assigneeId !== undefined && data.assigneeId !== task.assigneeId) {
    const isAssigning = !!data.assigneeId;
    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        actorId: ctx.userId,
        type: isAssigning ? "assigned" : "unassigned",
        metadata: data.assigneeId
          ? { assigneeId: data.assigneeId }
          : { previousAssigneeId: task.assigneeId },
      },
    });
  }

  const updateData: Record<string, unknown> = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.priority !== undefined) updateData.priority = data.priority;
  if (data.dueDate !== undefined)
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId;

  return prisma.task.update({
    where: { id: task.id },
    data: updateData,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function deleteTask(
  ctx: RequestContext,
  projId: string,
  taskId: string,
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
  });
  if (!task) throw new AppError(404, "Task not found");

  await prisma.task.delete({ where: { id: task.id } });
}