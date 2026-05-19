import { NextRequest } from "next/server";
import { handleJoin } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleJoin(req, params.slug);
}