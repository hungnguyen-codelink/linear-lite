import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import { sendEmail } from '@/lib/email';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

export async function listWorkspaces(userId: string) {
  return prisma.workspace.findMany({ where: { members: { some: { userId } } } });
}

export async function createWorkspace(userId: string, name: string, slug: string) {
  if (await prisma.workspace.findUnique({ where: { slug } })) throw new AppError(409, 'slug_taken');
  return prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({ data: { name, slug } });
    await tx.workspaceMember.create({ data: { userId, workspaceId: ws.id, role: 'owner' } });
    return ws;
  });
}

export async function getWorkspace(ctx: TenantContext) {
  return prisma.workspace.findUniqueOrThrow({ where: { id: ctx.workspaceId } });
}

export async function updateWorkspace(ctx: TenantContext, name: string) {
  assertRole(ctx, 'owner', 'admin');
  return prisma.workspace.update({ where: { id: ctx.workspaceId }, data: { name } });
}

export async function deleteWorkspace(ctx: TenantContext) {
  assertRole(ctx, 'owner');
  return prisma.workspace.delete({ where: { id: ctx.workspaceId } });
}

export async function generateInviteLink(ctx: TenantContext) {
  assertRole(ctx, 'owner', 'admin');
  const inviteToken = crypto.randomBytes(16).toString('hex');
  await prisma.workspace.update({ where: { id: ctx.workspaceId }, data: { inviteToken } });
  return { inviteToken };
}

export async function joinWorkspace(userId: string, slug: string, token: string) {
  const ws = await prisma.workspace.findUnique({ where: { slug } });
  if (!ws || ws.inviteToken !== token) throw new AppError(400, 'invalid_invite_token');
  const existing = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId: ws.id } },
  });
  if (existing) return existing;
  return prisma.workspaceMember.create({ data: { userId, workspaceId: ws.id, role: 'member' } });
}

export async function listMembers(ctx: TenantContext) {
  return prisma.workspaceMember.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function inviteMember(ctx: TenantContext, email: string) {
  assertRole(ctx, 'owner', 'admin');
  const ws = await prisma.workspace.findUniqueOrThrow({ where: { id: ctx.workspaceId } });
  sendEmail(email, `You've been invited to ${ws.name}`, `Join with token: ${ws.inviteToken ?? '(generate an invite link first)'}`);
  return { sent: true };
}

export async function removeMember(ctx: TenantContext, targetUserId: string) {
  if (ctx.userId !== targetUserId) assertRole(ctx, 'owner', 'admin');
  await prisma.workspaceMember.deleteMany({ where: { userId: targetUserId, workspaceId: ctx.workspaceId } });
}
