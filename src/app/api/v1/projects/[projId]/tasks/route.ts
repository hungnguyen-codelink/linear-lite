import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/task/router';

type P = { params: { projId: string } };

export const GET = (req: NextRequest, { params }: P) => handleList(req, params.projId);
export const POST = (req: NextRequest, { params }: P) => handleCreate(req, params.projId);
