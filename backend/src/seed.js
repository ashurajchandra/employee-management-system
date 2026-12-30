import { departments, employees } from './demo-data.js';

/**
 * Loads the demo departments and employees, once per database.
 * One statement, so it either all lands or none of it does. Existing rows are never changed,
 * and the marker row means demo records you delete don't come back on the next start.
 */
const SEED = `
  WITH marker AS (
    INSERT INTO applied_seeds (name) VALUES ('demo') ON CONFLICT DO NOTHING RETURNING name
  ), added AS (
    INSERT INTO departments (name, description, color)
    SELECT d.name, d.description, d.color
    FROM json_to_recordset($1::json) AS d (name text, description text, color text)
    WHERE EXISTS (SELECT 1 FROM marker)
    ON CONFLICT DO NOTHING
    RETURNING id, name
  ), all_departments AS (
    SELECT id, name FROM added UNION SELECT id, name FROM departments
  )
  INSERT INTO employees
    (first_name, last_name, username, email, phone, job_title, department_id, joining_date, status)
  SELECT e."firstName", e."lastName", e.username, e.email, e.phone, e."jobTitle", d.id, e."joiningDate", e.status
  FROM json_to_recordset($2::json) AS e
    ("firstName" text, "lastName" text, username text, email text, phone text,
     "jobTitle" text, department text, "joiningDate" date, status text)
  JOIN all_departments d ON lower(d.name) = lower(e.department)
  WHERE EXISTS (SELECT 1 FROM marker)
  ON CONFLICT DO NOTHING
  RETURNING id
`;

export async function seedDemoData(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS applied_seeds (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  const { rows } = await db.query(SEED, [JSON.stringify(departments), JSON.stringify(employees)]);
  return rows.length;
}
