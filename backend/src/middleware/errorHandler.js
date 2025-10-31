'use strict';

const { AppError } = require('../errors');

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err instanceof AppError ? err.statusCode : 500;
  const message = err instanceof AppError ? err.message : 'Internal Server Error';
  const details = err instanceof AppError ? err.details : undefined;

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  return res.status(status).json({
    error: {
      message,
      details
    }
  });
}

module.exports = {
  errorHandler
};
