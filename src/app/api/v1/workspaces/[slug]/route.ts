import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/workspace/router';

type P = { params: { slug: string } };

export const GET = (req: NextRequest, { params }: P) => handleGet(req, params.slug);
export const PATCH = (req: NextRequest, { params }: P) => handleUpdate(req, params.slug);
export const DELETE = (req: NextRequest, { params }: P) => handleDelete(req, params.slug);
