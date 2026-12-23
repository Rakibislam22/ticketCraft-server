import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type {
  GoogleAuthInput,
  LoginInput,
  RegisterInput,
} from './auth.schema.ts';
import {
  getCurrentUser,
  loginUser,
  loginWithGoogle,
  registerUser,
} from './auth.service.ts';

export async function registerController(req: Request, res: Response) {
  const result = await registerUser(req.body as RegisterInput);
  res.status(201).json(result);
}

export async function loginController(req: Request, res: Response) {
  const result = await loginUser(req.body as LoginInput);
  res.status(200).json(result);
}

export async function googleAuthController(req: Request, res: Response) {
  const result = await loginWithGoogle(req.body as GoogleAuthInput);
  res.status(200).json(result);
}

export async function meController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const user = await getCurrentUser(req.user.id);
  res.status(200).json(user);
}
