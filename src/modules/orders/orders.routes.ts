import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { requireRole } from '../../middleware/require-role.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import {
  cancelOrderController,
  createOrderController,
  deleteOrderController,
  getOrderController,
  listMyOrdersController,
} from './orders.controller.ts';
import { createOrderSchema, listMyOrdersQuerySchema } from './orders.schema.ts';

const ordersRouter = Router();

ordersRouter.use(verifyToken);

ordersRouter.post(
  '/',
  requireRole('attendee'),
  validate({ body: createOrderSchema }),
  asyncHandler(createOrderController),
);

ordersRouter.get(
  '/my',
  requireRole('attendee'),
  validate({ query: listMyOrdersQuerySchema }),
  asyncHandler(listMyOrdersController),
);

ordersRouter.get('/:id', asyncHandler(getOrderController));

ordersRouter.patch(
  '/:id/cancel',
  requireRole('attendee'),
  asyncHandler(cancelOrderController),
);

ordersRouter.delete(
  '/:id',
  requireRole('attendee'),
  asyncHandler(deleteOrderController),
);

export { ordersRouter };
