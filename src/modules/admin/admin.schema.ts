import { z } from 'zod';

export const listAdminUsersQuerySchema = z.object({
  q: z.string().trim().optional(),
  role: z.enum(['attendee', 'organizer', 'admin']).optional(),
  status: z.enum(['active', 'blocked']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['attendee', 'organizer', 'admin']),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'blocked']),
});

export const listAdminEventsQuerySchema = z.object({
  q: z.string().trim().optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'completed']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const updateEventStatusSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .refine(
    (data) => data.status !== 'rejected' || Boolean(data.reason?.trim()),
    {
      message: 'Rejection reason is required when rejecting an event.',
      path: ['reason'],
    },
  );

export const listAdminPaymentsQuerySchema = z.object({
  status: z.enum(['pending', 'paid', 'cancelled', 'expired']).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuerySchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type ListAdminEventsQuery = z.infer<typeof listAdminEventsQuerySchema>;
export type UpdateEventStatusInput = z.infer<typeof updateEventStatusSchema>;
export type ListAdminPaymentsQuery = z.infer<typeof listAdminPaymentsQuerySchema>;
