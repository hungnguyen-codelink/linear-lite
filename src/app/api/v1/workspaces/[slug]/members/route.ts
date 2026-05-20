import { NextRequest } from 'next/server';
import { handleListMembers, handleInviteMember } from '@/modules/workspace/router';

type P = { params: { slug: string } };

export const GET = (req: NextRequest, { params }: P) => handleListMembers(req, params.slug);
export const POST = (req: NextRequest, { params }: P) => handleInviteMember(req, params.slug);
