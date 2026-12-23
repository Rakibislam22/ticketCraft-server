import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import { getDashboardStats } from './dashboard.service.ts';

export async function getDashboardStatsController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const stats = await getDashboardStats(req.user.id, req.user.role);
  res.status(200).json(stats);
}
