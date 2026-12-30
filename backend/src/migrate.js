import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIRECTORY = fileURLToPath(new URL('../migrations/', import.meta.url));
const LOCK_ID = 720_431; // any fixed number: it makes parallel migrators wait for each other

const files = readdirSync(DIRECTORY)
  .filter((file) => /^\d{3}_\w+\.sql$/.test(file))
  .sort()
  .map((file) => {
    const sql = readFileSync(DIRECTORY + file, 'utf8');
    return { name: file.replace(/\.sql$/, ''), sql, checksum: createHash('sha256').update(sql).digest('hex') };
  });

/** Runs one step in a transaction, holding the migration lock. */
const locked = (db, step) =>
  db.transaction(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [LOCK_ID]);
    // Give up quickly rather than queue behind a long query and block the live app.
    await tx.query("SET LOCAL lock_timeout = '5s'");
    await tx.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    return step(tx);
  });

/** Applies every migration that hasn't run yet, in order. `upTo` is for tests. */
export async function migrateUp(db, { upTo } = {}) {
  const applied = [];
  for (const { name, sql, checksum } of files) {
    const ran = await locked(db, async (tx) => {
      const { rows } = await tx.query('SELECT checksum FROM schema_migrations WHERE name = $1', [name]);
      if (rows[0]) {
        if (rows[0].checksum !== checksum) throw new Error(`Migration ${name} was edited after it ran. Add a new one instead.`);
        return false;
      }
      await tx.exec(sql);
      await tx.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [name, checksum]);
      return true;
    });
    if (ran) applied.push(name);
    if (name === upTo) break;
  }
  return applied;
}

/** Undoes the most recent migration, if it has a .down.sql file. */
export async function migrateDown(db) {
  return locked(db, async (tx) => {
    const { rows } = await tx.query('SELECT name FROM schema_migrations ORDER BY name DESC LIMIT 1');
    if (!rows[0]) return null;
    const { name } = rows[0];
    let sql;
    try {
      sql = readFileSync(`${DIRECTORY}${name}.down.sql`, 'utf8');
    } catch {
      throw new Error(`${name} can't be undone: it has no .down.sql file`);
    }
    await tx.exec(sql);
    await tx.query('DELETE FROM schema_migrations WHERE name = $1', [name]);
    return name;
  });
}
