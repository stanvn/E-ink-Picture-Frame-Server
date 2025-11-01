import createApp from './app';
import { env } from './config';
import { ensureStorage } from './bootstrap/ensureStorage';

ensureStorage();

const app = createApp();

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on port ${env.port}`);
});
