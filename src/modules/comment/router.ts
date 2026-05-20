import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getRequestContext } from "@/lib/auth-context";
import * as commentService from "./service";
import { createCommentSchema } from "./schemas";

export async function handleList(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const comments = await commentService.listComments(ctx, projId, taskId);
  return success(comments);
}

export async function handleCreate(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = await getRequestContext(req, { projectId: projId });
  const body = await req.json();
  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const comment = await commentService.createComment(
    ctx,
    projId,
    taskId,
    parsed.data.body,
    parsed.data.parentId,
  );
  return success(comment);
}
