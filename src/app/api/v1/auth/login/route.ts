import { NextRequest } from "next/server";
import { handleLogin } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleLogin(req);
}