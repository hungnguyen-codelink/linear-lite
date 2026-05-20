import { NextRequest } from 'next/server';
import { handleGenerateInviteLink } from '@/modules/workspace/router';

export const POST = (req: NextRequest, { params }: { params: { slug: string } }) =>
  handleGenerateInviteLink(req, params.slug);
