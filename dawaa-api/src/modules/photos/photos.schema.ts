import { z } from 'zod';

export const reorderSchema = z.object({
  photoIds: z.array(z.uuid()).min(1).max(50),
});

export type ReorderInput = z.infer<typeof reorderSchema>;