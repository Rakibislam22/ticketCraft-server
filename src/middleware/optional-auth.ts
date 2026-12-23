import type { NextFunction, Request, Response } from 'express';
import { verifyJwt } from '../lib/jwt.ts';
import { UserModel } from '../models/user.model.ts';

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyJwt(token);
    const user = await UserModel.findById(payload.sub);
    if (user && user.status === 'active') {
      req.user = {
        id: user.id,
        role: user.role,
        status: user.status,
        email: user.email,
        name: user.name,
      };
    }
  } catch {
    // Public route: ignore invalid or expired tokens.
  }

  next();
}
