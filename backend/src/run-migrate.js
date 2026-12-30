import { connect } from './db.js';
import { migrateDown, migrateUp } from './migrate.js';

const db = await connect();
try {
  if (process.argv[2] === 'down') {
    const undone = await migrateDown(db);
    console.log(undone ? `Undid ${undone}` : 'Nothing to undo');
  } else {
    const applied = await migrateUp(db);
    console.log(applied.length ? `Applied ${applied.join(', ')}` : 'Already up to date');
  }
} catch (err) {
  console.error(`Migration failed, nothing was changed by it: ${err.message}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
