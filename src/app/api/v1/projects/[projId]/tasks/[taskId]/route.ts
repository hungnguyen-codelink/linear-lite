import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/task/router';

type P = { params: { projId: string; taskId: string } };

export const GET = (req: NextRequest, { params }: P) => handleGet(req, params.projId, params.taskId);
export const PATCH = (req: NextRequest, { params }: P) => handleUpdate(req, params.projId, params.taskId);
export const DELETE = (req: NextRequest, { params }: P) => handleDelete(req, params.projId, params.taskId);
