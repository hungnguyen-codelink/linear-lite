import { NextRequest } from "next/server";
import { handleLogout } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleLogout(req);
}