import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleList, handleCreate } from "@/modules/workspace/router";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return safe(handleList, req);
}

export async function POST(req: NextRequest) {
  return safe(handleCreate, req);
}
