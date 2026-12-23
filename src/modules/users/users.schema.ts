import { z } from 'zod';

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  photoUrl: z.string().url().nullable().optional(),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
