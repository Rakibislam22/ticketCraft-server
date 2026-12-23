import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { requireRole } from '../../middleware/require-role.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import {
  listAdminEventsController,
  listAdminPaymentsController,
  listAdminUsersController,
  updateEventStatusController,
  updateUserRoleController,
  updateUserStatusController,
} from './admin.controller.ts';
import {
  listAdminEventsQuerySchema,
  listAdminPaymentsQuerySchema,
  listAdminUsersQuerySchema,
  updateEventStatusSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from './admin.schema.ts';

const adminRouter = Router();

adminRouter.use(verifyToken, requireRole('admin'));

adminRouter.get(
  '/users',
  validate({ query: listAdminUsersQuerySchema }),
  asyncHandler(listAdminUsersController),
);

adminRouter.patch(
  '/users/:id/role',
  validate({ body: updateUserRoleSchema }),
  asyncHandler(updateUserRoleController),
);

adminRouter.patch(
  '/users/:id/status',
  validate({ body: updateUserStatusSchema }),
  asyncHandler(updateUserStatusController),
);

adminRouter.get(
  '/events',
  validate({ query: listAdminEventsQuerySchema }),
  asyncHandler(listAdminEventsController),
);

adminRouter.patch(
  '/events/:id/status',
  validate({ body: updateEventStatusSchema }),
  asyncHandler(updateEventStatusController),
);

adminRouter.get(
  '/payments',
  validate({ query: listAdminPaymentsQuerySchema }),
  asyncHandler(listAdminPaymentsController),
);

export { adminRouter };
