import { NextRequest } from 'next/server';
import { ok, handleError, AppError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import { prisma } from '@/lib/prisma';
import * as svc from './service';
import { CreateCommentSchema } from './schemas';

async function ctxFromTask(req: NextRequest, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: { include: { workspace: true } } } });
  if (!task) throw new AppError(403, 'forbidden');
  return getTenantContext(req, task.project.workspace.slug);
}

export async function handleList(req: NextRequest, taskId: string) {
  try { return ok(await svc.listComments(await ctxFromTask(req, taskId), taskId)); }
  catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest, taskId: string) {
  try {
    const ctx = await ctxFromTask(req, taskId);
    const { body, parentId } = CreateCommentSchema.parse(await req.json());
    return ok(await svc.createComment(ctx, taskId, body, parentId));
  } catch (e) { return handleError(e); }
}
