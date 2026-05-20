import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleSignup } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return safe(handleSignup, req);
}
