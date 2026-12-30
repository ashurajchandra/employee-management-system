import { createApp } from './app.js';
import { config } from './config.js';
import { createDb } from './db.js';
import { seedDemoData } from './seed.js';

const db = await createDb();
if (config.seedDemoData) {
  const added = await seedDemoData(db);
  if (added) console.log(`Added ${added} demo employees`);
}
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
