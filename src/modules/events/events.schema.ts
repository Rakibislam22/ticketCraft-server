import { z } from 'zod';

const categoryEnum = z.enum([
  'music',
  'tech',
  'sports',
  'food',
  'art',
  'business',
  'education',
  'other',
]);

export const listEventsQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: categoryEnum.optional(),
  city: z.string().trim().optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z
    .enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest'])
    .default('date_asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(9),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  category: categoryEnum,
  venue: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(120),
  startsAt: z.string().datetime(),
  imageUrl: z.string().url().nullable().optional(),
  priceMinor: z.number().int().min(0),
  totalSeats: z.number().int().min(1).max(100000),
  maxPerOrder: z.number().int().min(1).max(20).optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const listOrganizerEventsQuerySchema = z.object({
  q: z.string().trim().optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'completed']).optional(),
  sort: z
    .enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListOrganizerEventsQuery = z.infer<
  typeof listOrganizerEventsQuerySchema
>;
