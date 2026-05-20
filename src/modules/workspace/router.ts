import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getRequestContext, getUserId } from "@/lib/auth-context";
import * as workspaceService from "./service";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  joinWorkspaceSchema,
  inviteByEmailSchema,
} from "./schemas";

export async function handleList(req: NextRequest) {
  const userId = await getUserId(req);
  const workspaces = await workspaceService.listWorkspaces({ userId });
  return success(workspaces);
}

export async function handleCreate(req: NextRequest) {
  const userId = await getUserId(req);
  const body = await req.json();
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const workspace = await workspaceService.createWorkspace(
    { userId },
    parsed.data.name,
    parsed.data.slug,
  );
  return success(workspace);
}

export async function handleGet(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const workspace = await workspaceService.getWorkspace(ctx, slug);
  return success(workspace);
}

export async function handleUpdate(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const body = await req.json();
  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const workspace = await workspaceService.updateWorkspace(ctx, slug, parsed.data);
  return success(workspace);
}

export async function handleDelete(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  await workspaceService.deleteWorkspace(ctx, slug);
  return success({ deleted: true });
}

export async function handleGenerateInviteLink(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const result = await workspaceService.generateInviteLink(ctx, slug);
  return success(result);
}

export async function handleJoin(req: NextRequest, _slug: string) {
  const userId = await getUserId(req);
  const body = await req.json();
  const parsed = joinWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await workspaceService.joinWorkspace(
    { userId },
    parsed.data.token,
  );
  return success(result);
}

export async function handleInviteByEmail(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const body = await req.json();
  const parsed = inviteByEmailSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await workspaceService.inviteByEmail(
    ctx,
    slug,
    parsed.data.email,
    parsed.data.role,
  );
  return success(result);
}

export async function handleRemoveMember(
  req: NextRequest,
  slug: string,
  targetUserId: string,
) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  await workspaceService.removeMember(ctx, slug, targetUserId);
  return success({ removed: true });
}
