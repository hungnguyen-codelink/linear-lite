import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleLogout } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return safe(handleLogout, req);
}
