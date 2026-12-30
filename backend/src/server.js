import { createApp } from './app.js';
import { config } from './config.js';
import { createDb } from './db.js';

const db = await createDb();
const server = createApp(db).listen(config.port, () => {
  console.log(`EMS API listening on port ${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
