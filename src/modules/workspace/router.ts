import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import { getAuthContext, getTenantContext } from '@/lib/auth-context';
import * as svc from './service';
import { CreateWorkspaceSchema, UpdateWorkspaceSchema, JoinSchema, InviteMemberSchema } from './schemas';

export async function handleList(req: NextRequest) {
  try { const { userId } = getAuthContext(req); return ok(await svc.listWorkspaces(userId)); }
  catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest) {
  try {
    const { userId } = getAuthContext(req);
    const b = CreateWorkspaceSchema.parse(await req.json());
    return ok(await svc.createWorkspace(userId, b.name, b.slug));
  } catch (e) { return handleError(e); }
}

export async function handleGet(req: NextRequest, slug: string) {
  try { return ok(await svc.getWorkspace(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleUpdate(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = UpdateWorkspaceSchema.parse(await req.json());
    return ok(await svc.updateWorkspace(ctx, name));
  } catch (e) { return handleError(e); }
}

export async function handleDelete(req: NextRequest, slug: string) {
  try { await svc.deleteWorkspace(await getTenantContext(req, slug)); return ok(null); }
  catch (e) { return handleError(e); }
}

export async function handleGenerateInviteLink(req: NextRequest, slug: string) {
  try { return ok(await svc.generateInviteLink(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleJoin(req: NextRequest, slug: string) {
  try {
    const { userId } = getAuthContext(req);
    const { token } = JoinSchema.parse(await req.json());
    return ok(await svc.joinWorkspace(userId, slug, token));
  } catch (e) { return handleError(e); }
}

export async function handleListMembers(req: NextRequest, slug: string) {
  try { return ok(await svc.listMembers(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleInviteMember(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { email } = InviteMemberSchema.parse(await req.json());
    return ok(await svc.inviteMember(ctx, email));
  } catch (e) { return handleError(e); }
}

export async function handleRemoveMember(req: NextRequest, slug: string, targetUserId: string) {
  try { await svc.removeMember(await getTenantContext(req, slug), targetUserId); return ok(null); }
  catch (e) { return handleError(e); }
}
