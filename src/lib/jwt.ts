import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import type { UserRole } from '../models/user.model.ts';
import { AppError } from './app-error.ts';

export interface JwtPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export function signToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyJwt(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded || typeof decoded.sub !== 'string') {
      throw new AppError('UNAUTHENTICATED', 401, 'Invalid token.');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError('TOKEN_EXPIRED', 401, 'Token has expired.');
    }
    throw new AppError('UNAUTHENTICATED', 401, 'Invalid token.');
  }
}
