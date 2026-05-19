import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/comment/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleList(req, params.projId, params.taskId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleCreate(req, params.projId, params.taskId);
}