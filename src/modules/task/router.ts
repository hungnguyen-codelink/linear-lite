import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getRequestContext } from "@/lib/auth-context";
import * as taskService from "./service";
import { createTaskSchema, updateTaskSchema } from "./schemas";

export async function handleList(req: NextRequest, projId: string) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const url = new URL(req.url);
  const statusFilter = url.searchParams.get("status") ?? undefined;
  const tasks = await taskService.listTasks(ctx, projId, statusFilter);
  return success(tasks);
}

export async function handleCreate(req: NextRequest, projId: string) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const task = await taskService.createTask(ctx, projId, parsed.data);
  return success(task);
}

export async function handleGet(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const task = await taskService.getTask(ctx, projId, taskId);
  return success(task);
}

export async function handleUpdate(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const body = await req.json();
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const task = await taskService.updateTask(ctx, projId, taskId, parsed.data);
  return success(task);
}

export async function handleDelete(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = await getRequestContext(req, { projectId: projId });
  await taskService.deleteTask(ctx, projId, taskId);
  return success({ deleted: true });
}
