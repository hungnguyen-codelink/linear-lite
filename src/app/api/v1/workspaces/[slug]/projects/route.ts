import { NextRequest } from "next/server";
import { safe } from "@/lib/errors";
import { handleList, handleCreate } from "@/modules/project/router";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleList, req, params.slug);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return safe(handleCreate, req, params.slug);
}
