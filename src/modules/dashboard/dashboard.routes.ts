import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import { getDashboardStatsController } from './dashboard.controller.ts';

const dashboardRouter = Router();

dashboardRouter.get(
  '/stats',
  verifyToken,
  asyncHandler(getDashboardStatsController),
);

export { dashboardRouter };
