import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/task/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return handleList(req, params.projId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return handleCreate(req, params.projId);
}