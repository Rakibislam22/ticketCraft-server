import { z } from 'zod';

export const createOrderSchema = z.object({
  eventId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
});

export const listMyOrdersQuerySchema = z.object({
  status: z.enum(['pending', 'paid', 'cancelled', 'expired']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListMyOrdersQuery = z.infer<typeof listMyOrdersQuerySchema>;
