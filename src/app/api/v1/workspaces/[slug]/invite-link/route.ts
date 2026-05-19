import { NextRequest } from "next/server";
import { handleGenerateInviteLink } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleGenerateInviteLink(req, params.slug);
}