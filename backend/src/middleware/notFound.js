'use strict';

const { AppError } = require('../errors');

function notFound(req, res, next) {
  next(new AppError('Resource not found', 404));
}

module.exports = {
  notFound
};
