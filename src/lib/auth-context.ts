import { NextRequest } from 'next/server';
import { prisma } from './prisma';
import { AppError } from './errors';
import type { AuthContext, TenantContext } from './types';

export function getAuthContext(req: NextRequest): AuthContext {
  const userId = req.headers.get('x-user-id');
  if (!userId) throw new AppError(401, 'unauthorized');
  return { userId };
}

export async function getTenantContext(req: NextRequest, slug: string): Promise<TenantContext> {
  const { userId } = getAuthContext(req);
  const member = await prisma.workspaceMember.findFirst({
    where: { userId, workspace: { slug } },
  });
  if (!member) throw new AppError(403, 'forbidden');
  return { userId, workspaceId: member.workspaceId, role: member.role as TenantContext['role'] };
}
