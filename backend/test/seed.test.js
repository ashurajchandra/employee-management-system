import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDb } from '../src/db.js';
import { departments, employees } from '../src/demo-data.js';
import { seedDemoData } from '../src/seed.js';
import { departmentSchema, employeeSchema } from '../src/validation.js';

test('demo records follow the same rules as real ones', () => {
  assert.equal(departments.length, 50);
  assert.equal(employees.length, 200);
  assert.equal(new Set(employees.map((e) => e.username)).size, 200);
  for (const d of departments) departmentSchema.parse(d);
  for (const e of employees) employeeSchema.parse({ ...e, departmentId: 1 });
});

test('seeds once, links every employee, and leaves existing rows alone', async () => {
  const db = await createDb({ databaseUrl: process.env.TEST_DATABASE_URL ?? '', dataDir: '' });
  const count = async (sql) => (await db.query(sql)).rows[0].n;
  try {
    await db.query("UPDATE departments SET description = 'Mine' WHERE name = 'Sales'");
    assert.equal(await seedDemoData(db), 200);
    assert.equal(await count('SELECT count(*)::int AS n FROM departments'), 50);
    assert.equal(await count('SELECT count(DISTINCT department_id)::int AS n FROM employees'), 50);
    assert.equal(await count("SELECT count(*)::int AS n FROM departments WHERE description = 'Mine'"), 1);

    await db.query("DELETE FROM employees WHERE username = 'aarav.sharma'");
    assert.equal(await seedDemoData(db), 0);
    assert.equal(await count('SELECT count(*)::int AS n FROM employees'), 199);
  } finally {
    await db.close();
  }
});
