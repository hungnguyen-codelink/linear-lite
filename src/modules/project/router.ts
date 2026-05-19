import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getAuthContext } from "@/middleware";
import * as projectService from "./service";
import { createProjectSchema, updateProjectSchema } from "./schemas";

export async function handleList(req: NextRequest) {
  const ctx = getAuthContext();
  const projects = await projectService.listProjects(ctx);
  return success(projects);
}

export async function handleCreate(req: NextRequest) {
  const ctx = getAuthContext();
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

export async function handleGet(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const project = await projectService.getProject(ctx, projId);
  return success(project);
}

export async function handleUpdate(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const project = await projectService.updateProject(ctx, projId, parsed.data);
  return success(project);
}

export async function handleDelete(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  await projectService.deleteProject(ctx, projId);
  return success({ deleted: true });
}