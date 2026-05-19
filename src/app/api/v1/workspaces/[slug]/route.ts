import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/workspace/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleGet(req, params.slug);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleUpdate(req, params.slug);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleDelete(req, params.slug);
}