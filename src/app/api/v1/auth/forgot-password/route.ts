import { NextRequest } from "next/server";
import { handleForgotPassword } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleForgotPassword(req);
}