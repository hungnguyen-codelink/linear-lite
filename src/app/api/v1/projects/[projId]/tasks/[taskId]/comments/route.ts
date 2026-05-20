import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleList, handleCreate } from "@/modules/comment/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return safe(handleList, req, params.projId, params.taskId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return safe(handleCreate, req, params.projId, params.taskId);
}
