import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext, Role } from "@/lib/types";
import { sendEmail } from "@/lib/email";
import crypto from "crypto";

function requireRole(ctx: RequestContext, role: Role) {
  if (!hasRole(ctx.role ?? "", role)) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listWorkspaces(ctx: RequestContext) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: ctx.userId },
    include: {
      workspace: {
        select: { id: true, name: true, slug: true, createdAt: true },
      },
    },
  });
  return memberships.map((m) => ({
    ...m.workspace,
    role: m.role,
  }));
}

export async function createWorkspace(
  ctx: RequestContext,
  name: string,
  slug: string,
) {
  const existing = await prisma.workspace.findUnique({ where: { slug } });
  if (existing) throw new AppError(409, "Slug already taken");

  const workspace = await prisma.workspace.create({
    data: {
      name,
      slug,
      members: {
        create: { userId: ctx.userId, role: "owner" },
      },
    },
    select: { id: true, name: true, slug: true, createdAt: true },
  });

  return workspace;
}

export async function getWorkspace(ctx: RequestContext, slug: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      members: {
        select: {
          userId: true,
          role: true,
          joinedAt: true,
          user: { select: { id: true, email: true, name: true } },
        },
      },
    },
  });
  if (!workspace) throw new AppError(404, "Workspace not found");

  return workspace;
}

export async function updateWorkspace(
  ctx: RequestContext,
  slug: string,
  data: { name?: string },
) {
  requireRole(ctx, "admin");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  return prisma.workspace.update({
    where: { id: workspace.id },
    data,
    select: { id: true, name: true, slug: true, createdAt: true },
  });
}

export async function deleteWorkspace(ctx: RequestContext, slug: string) {
  requireRole(ctx, "owner");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  await prisma.workspace.delete({ where: { id: workspace.id } });
}

export async function generateInviteLink(ctx: RequestContext, slug: string) {
  requireRole(ctx, "admin");

  const token = crypto.randomBytes(16).toString("hex");

  await prisma.workspace.update({
    where: { slug },
    data: { inviteToken: token },
  });

  return { inviteLink: `/join?token=${token}` };
}

export async function joinWorkspace(ctx: RequestContext, token: string) {
  const workspace = await prisma.workspace.findFirst({
    where: { inviteToken: token },
  });
  if (!workspace) throw new AppError(400, "Invalid or expired invite link");

  const existing = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: ctx.userId,
        workspaceId: workspace.id,
      },
    },
  });
  if (existing) throw new AppError(409, "Already a member of this workspace");

  await prisma.workspaceMember.create({
    data: { userId: ctx.userId, workspaceId: workspace.id, role: "member" },
  });

  return { workspaceId: workspace.id, slug: workspace.slug };
}

export async function inviteByEmail(
  ctx: RequestContext,
  slug: string,
  email: string,
  role: string,
) {
  requireRole(ctx, "admin");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  const token = crypto.randomBytes(16).toString("hex");

  const inviteLink = `http://localhost:3000/join?token=${token}&email=${encodeURIComponent(email)}`;

  sendEmail(
    email,
    `You've been invited to ${workspace.name}`,
    `Join workspace "${workspace.name}" as ${role}: ${inviteLink}`,
  );

  return { invited: true };
}

export async function removeMember(
  ctx: RequestContext,
  slug: string,
  targetUserId: string,
) {
  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  // Allow self-removal, otherwise require admin
  if (ctx.userId !== targetUserId) {
    requireRole(ctx, "admin");
  }

  const targetMember = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: targetUserId,
        workspaceId: workspace.id,
      },
    },
  });
  if (!targetMember) throw new AppError(404, "Member not found");

  // Can't remove the owner
  if (targetMember.role === "owner") {
    throw new AppError(403, "Cannot remove the workspace owner");
  }

  await prisma.workspaceMember.delete({
    where: { id: targetMember.id },
  });
}