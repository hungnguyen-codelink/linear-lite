import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/workspace/router";

export async function GET(req: NextRequest) {
  return handleList(req);
}

export async function POST(req: NextRequest) {
  return handleCreate(req);
}