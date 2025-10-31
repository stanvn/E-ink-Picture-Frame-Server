'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const framesRouter = require('./routes/frames');
const photosRouter = require('./routes/photos');
const { notFound } = require('./middleware/notFound');
const { errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(morgan('dev'));

  app.use('/api/frames', framesRouter);
  app.use('/api/photos', photosRouter);

  // Basic readiness check for deployment targets and local testing
  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
