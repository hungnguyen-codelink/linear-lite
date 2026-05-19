import { NextRequest } from "next/server";
import { handleSignup } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleSignup(req);
}