import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleList, handleCreate } from "@/modules/task/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return safe(handleList, req, params.projId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return safe(handleCreate, req, params.projId);
}
