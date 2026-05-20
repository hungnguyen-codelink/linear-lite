import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleRefresh } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return safe(handleRefresh, req);
}
