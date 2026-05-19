import { NextRequest } from "next/server";
import { handleResetPassword } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleResetPassword(req);
}