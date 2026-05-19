import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { error } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { RequestContext } from "@/lib/types";

const PUBLIC_PATHS = [
  "/api/v1/auth/signup",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
];

let storedContext: RequestContext | null = null;

export function setAuthContext(ctx: RequestContext) {
  storedContext = ctx;
}

export function getAuthContext(): RequestContext {
  if (!storedContext) throw new Error("Auth context not set");
  return storedContext;
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => path.startsWith(p))) {
    return NextResponse.next();
  }

  // Non-API paths pass through (pages)
  if (!path.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Require auth for all other API routes
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return error(401, "Missing authorization header");
  }

  const token = authHeader.slice(7);
  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    return error(401, "Invalid or expired token");
  }

  if (payload.type === "refresh") {
    return error(401, "Refresh token cannot be used for API access");
  }

  const userId = payload.sub as string;

  // Skip membership check for join endpoint (user isn't a member yet)
  const isJoinPath = path.endsWith("/join");
  if (isJoinPath) {
    const slug = path.split("/")[4];
    const workspace = await prisma.workspace.findUnique({ where: { slug } });
    if (!workspace) return error(404, "Workspace not found");
    storedContext = { userId, workspaceId: workspace.id };
    return NextResponse.next();
  }

  // Tenant isolation for workspace-scoped routes
  const slugMatch = path.match(/\/workspaces\/([^\/]+)/);
  if (slugMatch) {
    const slug = slugMatch[1];
    const workspace = await prisma.workspace.findUnique({ where: { slug } });
    if (!workspace) return error(404, "Workspace not found");

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: { userId, workspaceId: workspace.id },
      },
    });
    if (!member) return error(403, "You are not a member of this workspace");

    storedContext = {
      userId,
      workspaceId: workspace.id,
      role: member.role,
    };
  } else {
    storedContext = { userId };
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};