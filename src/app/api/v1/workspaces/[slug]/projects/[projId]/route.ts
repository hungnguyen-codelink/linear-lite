import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleGet, handleUpdate, handleDelete } from "@/modules/project/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return safe(handleGet, req, params.slug, params.projId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return safe(handleUpdate, req, params.slug, params.projId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return safe(handleDelete, req, params.slug, params.projId);
}
