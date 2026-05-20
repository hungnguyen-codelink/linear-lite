import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleGet, handleUpdate, handleDelete } from "@/modules/task/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return safe(handleGet, req, params.projId, params.taskId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return safe(handleUpdate, req, params.projId, params.taskId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return safe(handleDelete, req, params.projId, params.taskId);
}
