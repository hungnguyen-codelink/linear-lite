import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleRemoveMember } from "@/modules/workspace/router";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; userId: string } },
) {
  return safe(handleRemoveMember, req, params.slug, params.userId);
}
