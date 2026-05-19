import { NextRequest } from "next/server";
import { handleRemoveMember } from "@/modules/workspace/router";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; userId: string } },
) {
  return handleRemoveMember(req, params.slug, params.userId);
}