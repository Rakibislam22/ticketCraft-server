import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/app-error.ts';
import { verifyJwt } from '../lib/jwt.ts';
import { UserModel, type UserRole, type UserStatus } from '../models/user.model.ts';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  status: UserStatus;
  email: string;
  name: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export async function verifyToken(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
    }

    const payload = verifyJwt(token);
    const user = await UserModel.findById(payload.sub);

    if (!user) {
      throw new AppError('UNAUTHENTICATED', 401, 'User account not found.');
    }

    if (user.status === 'blocked') {
      throw new AppError('USER_BLOCKED', 403, 'Your account is blocked.');
    }

    req.user = {
      id: user.id,
      role: user.role,
      status: user.status,
      email: user.email,
      name: user.name,
    };

    next();
  } catch (err) {
    next(err);
  }
}
