import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors';

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const appError = err instanceof AppError ? err : null;
  const status = appError ? appError.statusCode : 500;
  const message = appError ? appError.message : 'Internal Server Error';
  const details = appError ? appError.details : undefined;

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(status).json({
    error: {
      message,
      details
    }
  });
}
