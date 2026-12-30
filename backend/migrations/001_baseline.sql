-- The schema as it was before migrations existed. On the live database every
-- statement here is a no-op; on a new database it creates the original tables.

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
