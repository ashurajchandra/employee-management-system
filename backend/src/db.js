import { mkdirSync } from 'node:fs';
import { config } from './config.js';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS departments (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS departments_name_key ON departments (lower(name));

  CREATE TABLE IF NOT EXISTS employees (
    id            SERIAL PRIMARY KEY,
    first_name    TEXT NOT NULL,
    last_name     TEXT NOT NULL,
    username      TEXT NOT NULL,
    email         TEXT NOT NULL,
    phone         TEXT NOT NULL DEFAULT '',
    job_title     TEXT NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments (id) ON DELETE RESTRICT,
    joining_date  DATE NOT NULL,
    status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'left')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS employees_username_key ON employees (lower(username));
  CREATE UNIQUE INDEX IF NOT EXISTS employees_email_key ON employees (lower(email));
  CREATE INDEX IF NOT EXISTS employees_department_idx ON employees (department_id);
`;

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
async function connect(databaseUrl, dataDir) {
  if (databaseUrl) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: databaseUrl });
    pool.on('error', (err) => console.error('Database connection lost:', err.message));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir || undefined);
  return {
    query: (sql, params) => lite.query(sql, params),
    exec: (sql) => lite.exec(sql),
    close: () => lite.close(),
  };
}

export async function createDb({ databaseUrl = config.databaseUrl, dataDir = '.data/pg' } = {}) {
  const db = await connect(databaseUrl, dataDir);
  await db.exec(SCHEMA);
  await db.query(STARTER_DEPARTMENTS);
  return db;
}
