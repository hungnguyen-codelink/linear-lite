import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getRequestContext } from "@/lib/auth-context";
import * as projectService from "./service";
import { createProjectSchema, updateProjectSchema } from "./schemas";

export async function handleList(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const projects = await projectService.listProjects(ctx);
  return success(projects);
}

export async function handleCreate(req: NextRequest, slug: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const body = await req.json();
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const project = await projectService.createProject(
    ctx,
    parsed.data.name,
    parsed.data.slug,
  );
  return success(project);
}

export async function handleGet(req: NextRequest, slug: string, projId: string) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const project = await projectService.getProject(ctx, projId);
  return success(project);
}

export async function handleUpdate(
  req: NextRequest,
  slug: string,
  projId: string,
) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  const body = await req.json();
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const project = await projectService.updateProject(ctx, projId, parsed.data);
  return success(project);
}

export async function handleDelete(
  req: NextRequest,
  slug: string,
  projId: string,
) {
  const ctx = await getRequestContext(req, { workspaceSlug: slug });
  await projectService.deleteProject(ctx, projId);
  return success({ deleted: true });
}
