import { AppError } from '../../lib/app-error.ts';
import { verifyGoogleIdToken } from '../../lib/google-oauth.ts';
import { signToken } from '../../lib/jwt.ts';
import { hashPassword, verifyPassword } from '../../lib/password.ts';
import { UserModel } from '../../models/user.model.ts';
import type {
  GoogleAuthInput,
  LoginInput,
  RegisterInput,
} from './auth.schema.ts';

export async function registerUser(input: RegisterInput) {
  const existing = await UserModel.findOne({ email: input.email });
  if (existing) {
    throw new AppError('CONFLICT', 409, 'This email is already registered.');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
    authProvider: 'password',
  });

  const token = signToken(user.id, user.role);
  return { token, user: user.toJSON() };
}

export async function loginUser(input: LoginInput) {
  const user = await UserModel.findOne({ email: input.email }).select(
    '+passwordHash',
  );

  if (!user || !user.passwordHash) {
    throw new AppError('UNAUTHENTICATED', 401, 'Invalid email or password.');
  }

  const matches = await verifyPassword(input.password, user.passwordHash);
  if (!matches) {
    throw new AppError('UNAUTHENTICATED', 401, 'Invalid email or password.');
  }

  if (user.status === 'blocked') {
    throw new AppError('USER_BLOCKED', 403, 'Your account is blocked.');
  }

  const token = signToken(user.id, user.role);
  return { token, user: user.toJSON() };
}

export async function loginWithGoogle(input: GoogleAuthInput) {
  const googleUser = await verifyGoogleIdToken({
    idToken: input.idToken,
    accessToken: input.accessToken,
  });

  let user = await UserModel.findOne({ email: googleUser.email });
  if (!user) {
    user = await UserModel.create({
      name: googleUser.name,
      email: googleUser.email,
      photoUrl: googleUser.picture,
      role: input.role ?? 'attendee',
      authProvider: 'google',
    });
  } else if (user.status === 'blocked') {
    throw new AppError('USER_BLOCKED', 403, 'Your account is blocked.');
  }

  const token = signToken(user.id, user.role);
  return { token, user: user.toJSON() };
}

export async function getCurrentUser(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError('UNAUTHENTICATED', 401, 'User account not found.');
  }
  return user.toJSON();
}
