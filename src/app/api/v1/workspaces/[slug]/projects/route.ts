import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/project/router';

type P = { params: { slug: string } };

export const GET = (req: NextRequest, { params }: P) =>
  handleList(req, params.slug);

export const POST = (req: NextRequest, { params }: P) =>
  handleCreate(req, params.slug);
