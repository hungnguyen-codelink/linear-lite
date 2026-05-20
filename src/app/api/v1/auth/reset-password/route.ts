import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleResetPassword } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return safe(handleResetPassword, req);
}
