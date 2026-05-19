import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/project/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleGet(req, params.projId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleUpdate(req, params.projId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleDelete(req, params.projId);
}