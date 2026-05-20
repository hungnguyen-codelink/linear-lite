import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { error } from "@/lib/errors";

const PUBLIC_PATHS = [
  "/api/v1/auth/signup",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
];

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (PUBLIC_PATHS.some((p) => path.startsWith(p))) {
    return NextResponse.next();
  }

  if (!path.startsWith("/api/")) {
    return NextResponse.next();
  }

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

  const reqHeaders = new Headers(req.headers);
  reqHeaders.set("x-user-id", userId);

  return NextResponse.next({ request: { headers: reqHeaders } });
}

export const config = {
  matcher: ["/api/:path*"],
};
