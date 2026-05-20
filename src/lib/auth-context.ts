import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { RequestContext } from "@/lib/types";

type Opts = {
  workspaceSlug?: string;
  projectId?: string;
};

export async function getRequestContext(
  req: NextRequest,
  opts: Opts = {},
): Promise<RequestContext> {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError(401, "Not authenticated");

  let workspaceId: string | undefined;

  if (opts.workspaceSlug) {
    const workspace = await prisma.workspace.findUnique({
      where: { slug: opts.workspaceSlug },
      select: { id: true },
    });
    if (!workspace) throw new AppError(404, "Workspace not found");
    workspaceId = workspace.id;
  } else if (opts.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: opts.projectId },
      select: { workspaceId: true },
    });
    if (!project) throw new AppError(404, "Project not found");
    workspaceId = project.workspaceId;
  }

  if (!workspaceId) {
    return { userId };
  }

  const member = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId },
    },
    select: { role: true },
  });
  if (!member) throw new AppError(403, "You are not a member of this workspace");

  return { userId, workspaceId, role: member.role };
}

export async function getUserId(req: NextRequest): Promise<string> {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError(401, "Not authenticated");
  return userId;
}
