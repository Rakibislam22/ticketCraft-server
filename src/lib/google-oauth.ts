import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.ts';
import { AppError } from './app-error.ts';

export interface GoogleUserPayload {
  email: string;
  name: string;
  picture: string | null;
}

type GoogleVerifier = (idToken: string) => Promise<GoogleUserPayload>;

const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);

const defaultVerifier: GoogleVerifier = async (idToken: string) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(
      'INTERNAL',
      500,
      'Google OAuth is not configured on the server.',
    );
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
      throw new AppError(
        'UNAUTHENTICATED',
        401,
        'Google account email is not verified.',
      );
    }

    return {
      email: payload.email.toLowerCase(),
      name: payload.name?.trim() || payload.email.split('@')[0] || 'User',
      picture: payload.picture ?? null,
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError('UNAUTHENTICATED', 401, 'Invalid Google token.');
  }
};

let activeVerifier: GoogleVerifier = defaultVerifier;

export function setGoogleVerifierForTests(verifier: GoogleVerifier | null): void {
  activeVerifier = verifier ?? defaultVerifier;
}

export async function verifyGoogleIdToken(
  idToken: string,
): Promise<GoogleUserPayload> {
  return activeVerifier(idToken);
}
