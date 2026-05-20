import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleLogin } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return safe(handleLogin, req);
}
