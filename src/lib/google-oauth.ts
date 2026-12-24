import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.ts';
import { AppError } from './app-error.ts';

export interface GoogleUserPayload {
  email: string;
  name: string;
  picture: string | null;
}

type GoogleVerifier = (input: {
  idToken?: string;
  accessToken?: string;
}) => Promise<GoogleUserPayload>;

const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);

const defaultVerifier: GoogleVerifier = async (input) => {
  if (input.accessToken) {
    try {
      const res = await fetch(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: { Authorization: `Bearer ${input.accessToken}` },
        },
      );
      if (!res.ok) {
        throw new AppError('UNAUTHENTICATED', 401, 'Invalid Google token.');
      }
      const payload = (await res.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!payload.email || !payload.email_verified) {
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
  }

  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(
      'INTERNAL',
      500,
      'Google OAuth is not configured on the server.',
    );
  }

  if (!input.idToken) {
    throw new AppError('UNAUTHENTICATED', 401, 'Missing Google token.');
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: input.idToken,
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
  input: string | { idToken?: string; accessToken?: string },
): Promise<GoogleUserPayload> {
  if (typeof input === 'string') {
    return activeVerifier({ idToken: input });
  }
  return activeVerifier(input);
}
