'use strict';

const createApp = require('./app');
const { env } = require('./config');
const { ensureStorage } = require('./bootstrap/ensureStorage');

ensureStorage();

const app = createApp();

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on port ${env.port}`);
});
