import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import * as svc from './service';
import { CreateProjectSchema, UpdateProjectSchema } from './schemas';

export async function handleList(req: NextRequest, slug: string) {
  try {
    return ok(await svc.listProjects(await getTenantContext(req, slug)));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleCreate(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = CreateProjectSchema.parse(await req.json());
    return ok(await svc.createProject(ctx, name));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleGet(req: NextRequest, slug: string, projId: string) {
  try {
    return ok(await svc.getProject(await getTenantContext(req, slug), projId));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleUpdate(req: NextRequest, slug: string, projId: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = UpdateProjectSchema.parse(await req.json());
    return ok(await svc.updateProject(ctx, projId, name));
  } catch (e) {
    return handleError(e);
  }
}

export async function handleDelete(req: NextRequest, slug: string, projId: string) {
  try {
    await svc.deleteProject(await getTenantContext(req, slug), projId);
    return ok(null);
  } catch (e) {
    return handleError(e);
  }
}
