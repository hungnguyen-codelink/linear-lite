import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleGet, handleUpdate, handleDelete } from "@/modules/workspace/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleGet, req, params.slug);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleUpdate, req, params.slug);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleDelete, req, params.slug);
}
