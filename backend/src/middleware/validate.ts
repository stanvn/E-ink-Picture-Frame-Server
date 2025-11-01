import { RequestHandler } from 'express';
import { ObjectSchema, ValidationErrorItem } from 'joi';
import { AppError } from '../errors';

interface ValidationDetail {
  message: string;
  path: string;
}

function formatDetails(details?: readonly ValidationErrorItem[]): ValidationDetail[] | undefined {
  if (!details) {
    return undefined;
  }

  return details.map((detail) => ({
    message: detail.message,
    path: detail.path.join('.')
  }));
}

export function validateBody<T>(schema: ObjectSchema<T>): RequestHandler {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      next(new AppError('Validation failed', 400, formatDetails(error.details)));
      return;
    }

    req.body = value as typeof req.body;
    next();
  };
}
