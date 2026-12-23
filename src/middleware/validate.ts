import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../lib/app-error.ts';

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

function formatZodFields(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join('.') || 'root';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        next(
          new AppError('VALIDATION_ERROR', 400, 'Invalid route parameters.', {
            fields: formatZodFields(result.error.issues),
          }),
        );
        return;
      }
      req.params = result.data as Request['params'];
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        next(
          new AppError('VALIDATION_ERROR', 400, 'Invalid query parameters.', {
            fields: formatZodFields(result.error.issues),
          }),
        );
        return;
      }
      Object.defineProperty(req, 'query', {
        value: result.data,
        configurable: true,
        enumerable: true,
        writable: true,
      });
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        next(
          new AppError('VALIDATION_ERROR', 400, 'Validation failed.', {
            fields: formatZodFields(result.error.issues),
          }),
        );
        return;
      }
      req.body = result.data;
    }

    next();
  };
}
