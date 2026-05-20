import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/project/router';

type P = { params: { slug: string; projId: string } };

export const GET = (req: NextRequest, { params }: P) =>
  handleGet(req, params.slug, params.projId);

export const PATCH = (req: NextRequest, { params }: P) =>
  handleUpdate(req, params.slug, params.projId);

export const DELETE = (req: NextRequest, { params }: P) =>
  handleDelete(req, params.slug, params.projId);
