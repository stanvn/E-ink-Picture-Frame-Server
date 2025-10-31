'use strict';

const { AppError } = require('../errors');

function formatDetails(details) {
  if (!details) {
    return undefined;
  }
  return details.map((detail) => ({
    message: detail.message,
    path: detail.path.join('.')
  }));
}

function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return next(new AppError('Validation failed', 400, formatDetails(error.details)));
    }

    req.body = value;
    return next();
  };
}

module.exports = {
  validateBody
};
