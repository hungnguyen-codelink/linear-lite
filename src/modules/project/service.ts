import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

function slugify(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

async function assertOwnership(ctx: TenantContext, projId: string) {
  const p = await prisma.project.findUnique({ where: { id: projId } });
  if (!p || p.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return p;
}

export async function listProjects(ctx: TenantContext) {
  return prisma.project.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
  });
}

export async function createProject(ctx: TenantContext, name: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  return prisma.project.create({
    data: { name, slug: slugify(name), workspaceId: ctx.workspaceId },
  });
}

export async function getProject(ctx: TenantContext, projId: string) {
  return assertOwnership(ctx, projId);
}

export async function updateProject(ctx: TenantContext, projId: string, name: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertOwnership(ctx, projId);
  return prisma.project.update({ where: { id: projId }, data: { name } });
}

export async function deleteProject(ctx: TenantContext, projId: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertOwnership(ctx, projId);
  return prisma.project.delete({ where: { id: projId } });
}
