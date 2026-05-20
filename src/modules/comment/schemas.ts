import { z } from 'zod';

export const CreateCommentSchema = z.object({
  body: z.string().min(1),
  parentId: z.string().optional(),
});
