import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext } from "@/lib/types";

function requireRole(ctx: RequestContext) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listProjects(ctx: RequestContext) {
  requireRole(ctx);

  const projects = await prisma.project.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: "desc" },
  });

  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    workspaceId: p.workspaceId,
    createdAt: p.createdAt,
    taskCount: p._count.tasks,
  }));
}

export async function createProject(
  ctx: RequestContext,
  name: string,
  slug: string,
) {
  requireRole(ctx);

  const existing = await prisma.project.findUnique({
    where: { workspaceId_slug: { workspaceId: ctx.workspaceId!, slug } },
  });
  if (existing) throw new AppError(409, "Project slug already taken in this workspace");

  return prisma.project.create({
    data: { name, slug, workspaceId: ctx.workspaceId! },
    select: { id: true, name: true, slug: true, workspaceId: true, createdAt: true },
  });
}

export async function getProject(ctx: RequestContext, projId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
  });
  if (!project) throw new AppError(404, "Project not found");

  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
    workspaceId: project.workspaceId,
    createdAt: project.createdAt,
    taskCount: project._count.tasks,
  };
}

export async function updateProject(
  ctx: RequestContext,
  projId: string,
  data: { name?: string },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  return prisma.project.update({
    where: { id: project.id },
    data,
    select: { id: true, name: true, slug: true, workspaceId: true, createdAt: true },
  });
}

export async function deleteProject(ctx: RequestContext, projId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  await prisma.project.delete({ where: { id: project.id } });
}