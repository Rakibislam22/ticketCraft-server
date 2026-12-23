import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type { CreateOrderInput, ListMyOrdersQuery } from './orders.schema.ts';
import {
  cancelPendingOrder,
  createOrder,
  deleteOrder,
  getOrderById,
  listMyOrders,
  listOrganizerEventOrders,
} from './orders.service.ts';

export async function createOrderController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const result = await createOrder(
    req.user.id,
    req.user.email,
    req.body as CreateOrderInput,
  );
  res.status(201).json(result);
}

export async function listMyOrdersController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const result = await listMyOrders(
    req.user.id,
    req.query as unknown as ListMyOrdersQuery,
  );
  res.status(200).json(result);
}

export async function getOrderController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const order = await getOrderById(
    String(req.params.id),
    req.user.id,
    req.user.role,
  );
  res.status(200).json(order);
}

export async function cancelOrderController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const order = await cancelPendingOrder(String(req.params.id), req.user.id);
  res.status(200).json(order);
}

export async function deleteOrderController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  await deleteOrder(String(req.params.id), req.user.id);
  res.status(204).send();
}

export async function listOrganizerEventOrdersController(
  req: Request,
  res: Response,
) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const result = await listOrganizerEventOrders(
    String(req.params.id),
    req.user.id,
    req.query as unknown as ListMyOrdersQuery,
  );
  res.status(200).json(result);
}
