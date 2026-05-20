import { NextRequest } from "next/server";
import { handleMe } from "@/modules/auth/router";
import { safe } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return safe(handleMe, req);
}
