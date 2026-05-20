import { NextRequest } from 'next/server';
import { handleJoin } from '@/modules/workspace/router';

export const POST = (req: NextRequest, { params }: { params: { slug: string } }) =>
  handleJoin(req, params.slug);
