import { mkdirSync } from 'node:fs';
import { config } from './config.js';
import { migrateUp } from './migrate.js';

// Only runs on a completely empty database, so onboarding works from the first visit.
const STARTER_DEPARTMENTS = `
  INSERT INTO departments (name, description, color)
  SELECT * FROM (VALUES
    ('Engineering', 'Builds and runs the product', '#2F5FD0'),
    ('People',      'Hiring, onboarding and payroll', '#B8336A'),
    ('Finance',     'Budgets, invoices and accounts', '#1E7F5C'),
    ('Sales',       'New business and customer accounts', '#C2570C')
  ) AS starter (name, description, color)
  WHERE NOT EXISTS (SELECT 1 FROM departments)
`;

/** Real Postgres when a URL is given, otherwise an embedded one (no install needed). */
export async function connect({ databaseUrl = config.databaseUrl, dataDir = '.data/pg' } = {}) {
  if (databaseUrl) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: databaseUrl });
    pool.on('error', (err) => console.error('Database connection lost:', err.message));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      async transaction(work) {
        const client = await pool.connect();
        let broken;
        try {
          await client.query('BEGIN');
          const result = await work({
            query: (sql, params) => client.query(sql, params),
            exec: (sql) => client.query(sql),
          });
          await client.query('COMMIT');
          return result;
        } catch (err) {
          await client.query('ROLLBACK').catch((e) => { broken = e; });
          throw err;
        } finally {
          client.release(broken);
        }
      },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir || undefined);
  return {
    query: (sql, params) => lite.query(sql, params),
    exec: (sql) => lite.exec(sql),
    transaction: (work) => lite.transaction(work),
    close: () => lite.close(),
  };
}

/** Connects and brings the schema up to date. If a migration fails, the API doesn't start. */
export async function createDb(options) {
  const db = await connect(options);
  try {
    const applied = await migrateUp(db);
    if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`);
    await db.query(STARTER_DEPARTMENTS);
  } catch (err) {
    await db.close();
    throw err;
  }
  return db;
}
