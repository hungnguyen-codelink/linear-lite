import { z } from 'zod';

export const TaskStatusSchema = z.enum(['todo', 'in_progress', 'in_review', 'done']);
export const PrioritySchema = z.enum(['low', 'med', 'high']);

export const CreateTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  priority: PrioritySchema.default('med'),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
});

export const UpdateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: TaskStatusSchema.optional(),
  priority: PrioritySchema.optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});
