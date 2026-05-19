import { NextRequest } from "next/server";
import { handleInviteByEmail } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleInviteByEmail(req, params.slug);
}