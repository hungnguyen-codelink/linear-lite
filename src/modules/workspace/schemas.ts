import { z } from 'zod';

export const CreateWorkspaceSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'slug must be lowercase alphanumeric with hyphens'),
});

export const UpdateWorkspaceSchema = z.object({ name: z.string().min(1) });

export const JoinSchema = z.object({ token: z.string() });

export const InviteMemberSchema = z.object({ email: z.string().email() });
