import { z } from 'zod';

export const confirmPaymentSchema = z.object({
  sessionId: z.string().min(1),
});

export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;
