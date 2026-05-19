import { NextRequest } from "next/server";
import { handleRefresh } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleRefresh(req);
}