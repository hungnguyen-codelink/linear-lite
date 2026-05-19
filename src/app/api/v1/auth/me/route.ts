import { NextRequest } from "next/server";
import { handleMe } from "@/modules/auth/router";
import { getAuthContext } from "@/middleware";

export async function GET(req: NextRequest) {
  const ctx = getAuthContext();
  return handleMe(req, ctx);
}