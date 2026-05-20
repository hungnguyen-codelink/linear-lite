import { NextRequest } from 'next/server';
import { ok, handleError, AppError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import { prisma } from '@/lib/prisma';
import type { TaskStatus } from '@/lib/types';
import * as svc from './service';
import { CreateTaskSchema, UpdateTaskSchema, TaskStatusSchema } from './schemas';

async function resolveCtxFromProject(req: NextRequest, projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: { workspace: true } });
  if (!project) throw new AppError(403, 'forbidden');
  return getTenantContext(req, project.workspace.slug);
}

export async function handleList(req: NextRequest, projId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    const statusParam = new URL(req.url).searchParams.get('status');
    const status = statusParam ? TaskStatusSchema.parse(statusParam) : undefined;
    return ok(await svc.listTasks(ctx, projId, status as TaskStatus | undefined));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleCreate(req: NextRequest, projId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    return ok(await svc.createTask(ctx, projId, CreateTaskSchema.parse(await req.json())));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleGet(req: NextRequest, projId: string, taskId: string) {
  try {
    return ok(await svc.getTask(await resolveCtxFromProject(req, projId), taskId));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleUpdate(req: NextRequest, projId: string, taskId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    return ok(await svc.updateTask(ctx, taskId, UpdateTaskSchema.parse(await req.json())));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleDelete(req: NextRequest, projId: string, taskId: string) {
  try {
    await svc.deleteTask(await resolveCtxFromProject(req, projId), taskId);
    return ok(null);
  } catch (e) {
    return handleError(e);
  }
}
