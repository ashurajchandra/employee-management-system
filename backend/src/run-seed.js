import { createDb } from './db.js';
import { seedDemoData } from './seed.js';

const db = await createDb();
const added = await seedDemoData(db);
console.log(added ? `Added ${added} demo employees.` : 'Demo data was already loaded. Nothing changed.');
await db.close();
