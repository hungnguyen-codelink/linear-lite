import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleJoin } from "@/modules/workspace/router";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleJoin, req, params.slug);
}
