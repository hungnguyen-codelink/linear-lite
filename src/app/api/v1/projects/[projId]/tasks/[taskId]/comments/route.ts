import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/comment/router';

type P = { params: { taskId: string } };

export const GET = (req: NextRequest, { params }: P) => handleList(req, params.taskId);
export const POST = (req: NextRequest, { params }: P) => handleCreate(req, params.taskId);
