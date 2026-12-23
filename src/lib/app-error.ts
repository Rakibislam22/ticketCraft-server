export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'TOKEN_EXPIRED'
  | 'FORBIDDEN'
  | 'USER_BLOCKED'
  | 'NOT_FOUND'
  | 'NOT_ENOUGH_SEATS'
  | 'INVALID_STATE'
  | 'CONFLICT'
  | 'PAYMENT_NOT_COMPLETED'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export class AppError extends Error {
  code: ErrorCode;
  status: number;
  details: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    status: number,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
