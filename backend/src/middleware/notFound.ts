import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors';

export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError('Resource not found', 404));
}
