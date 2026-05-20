import { NextRequest } from 'next/server';
import { handleRemoveMember } from '@/modules/workspace/router';

type P = { params: { slug: string; userId: string } };

export const DELETE = (req: NextRequest, { params }: P) =>
  handleRemoveMember(req, params.slug, params.userId);
