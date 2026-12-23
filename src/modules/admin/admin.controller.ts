import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type {
  ListAdminUsersQuery,
  UpdateUserRoleInput,
  UpdateUserStatusInput,
} from './admin.schema.ts';
import {
  listUsersForAdmin,
  updateUserRoleByAdmin,
  updateUserStatusByAdmin,
} from './admin.service.ts';

export async function listAdminUsersController(req: Request, res: Response) {
  const result = await listUsersForAdmin(req.query as unknown as ListAdminUsersQuery);
  res.status(200).json(result);
}

export async function updateUserRoleController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const { role } = req.body as UpdateUserRoleInput;
  const user = await updateUserRoleByAdmin(req.user.id, String(req.params.id), role);
  res.status(200).json(user);
}

export async function updateUserStatusController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const { status } = req.body as UpdateUserStatusInput;
  const user = await updateUserStatusByAdmin(req.user.id, String(req.params.id), status);
  res.status(200).json(user);
}
