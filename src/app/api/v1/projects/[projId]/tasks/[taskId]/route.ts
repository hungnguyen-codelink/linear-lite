import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/task/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleGet(req, params.projId, params.taskId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleUpdate(req, params.projId, params.taskId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleDelete(req, params.projId, params.taskId);
}