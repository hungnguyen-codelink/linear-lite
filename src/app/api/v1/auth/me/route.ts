import { NextRequest } from "next/server";
import { handleMe } from "@/modules/auth/router";
import { getAuthContext } from "@/middleware";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = getAuthContext();
  return handleMe(req, ctx);
}