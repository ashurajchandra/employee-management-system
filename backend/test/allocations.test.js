import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { connect, createDb } from '../src/db.js';
import { migrateDown, migrateUp } from '../src/migrate.js';

const fresh = { databaseUrl: '', dataDir: '' };
const person = {
  firstName: 'Asha', lastName: 'Verma', username: 'asha.verma', email: 'asha@example.com',
  jobTitle: 'Engineer', joiningDate: '2025-01-06',
};
let db, server, call, one, two, three;

before(async () => {
  db = await createDb(fresh);
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  let token;
  call = async (method, path, body) => {
    const res = await fetch(`http://localhost:${server.address().port}/api${path}`, {
      method, body: body && JSON.stringify(body),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  token = (await call('POST', '/auth/login', { username: 'admin', password: 'admin123' })).body.token;
  [one, two, three] = (await call('GET', '/departments')).body.map((d) => d.id);
});
after(async () => { server.closeAllConnections(); server.close(); await db.close(); });

const split = (...pairs) => pairs.map(([departmentId, percentage]) => ({ departmentId, percentage }));
const read = (e) => e.allocations.map((a) => [a.department.id, a.percentage]);

test('splits an employee across departments', async () => {
  const { status, body } = await call('POST', '/employees', { ...person, allocations: split([one, 30], [two, 50]) });
  assert.equal(status, 201);
  assert.deepEqual(read(body), [[two, 50], [one, 30]]);
  for (const id of [one, two]) assert.equal((await call('GET', `/employees?departmentId=${id}`)).body.total, 1);
  assert.equal((await call('GET', `/employees?departmentId=${three}`)).body.total, 0);
  assert.equal((await call('GET', '/departments')).body.find((d) => d.id === one).employeeCount, 1);
  assert.equal((await call('DELETE', `/departments/${one}`)).status, 409);
});

test('rejects bad allocations', async () => {
  const other = { ...person, username: 'other', email: 'other@example.com' };
  for (const allocations of [
    [], split([one, 60], [two, 41]), split([one, 50], [one, 50]), split([one, 0]), split([one, 101]),
    split([one, 33.3]), split([one, 50], [99999, 50]),
  ]) {
    const { status, body } = await call('POST', '/employees', { ...other, allocations });
    assert.equal(status, 400, JSON.stringify(allocations));
    assert.ok(body.fields.allocations);
  }
  assert.ok((await call('POST', '/employees', other)).body.fields.allocations);
  assert.equal((await call('GET', '/employees')).body.total, 1);
});

test('the previous website version keeps a split unless it changes the department', async () => {
  const { id, department } = (await call('GET', '/employees')).body.items[0];
  const same = await call('PUT', `/employees/${id}`, { ...person, jobTitle: 'Lead', departmentId: department.id });
  assert.deepEqual(read(same.body), [[two, 50], [one, 30]]);
  const moved = await call('PUT', `/employees/${id}`, { ...person, departmentId: three });
  assert.deepEqual(read(moved.body), [[three, 100]]);
});

test('the database itself refuses more than 100%', async () => {
  const { id } = (await call('GET', '/employees')).body.items[0];
  await assert.rejects(db.query('INSERT INTO employee_allocations VALUES ($1, $2, 1)', [id, one]), /more than 100/);
});

test('migrates existing employees, runs once, and can be undone', async () => {
  const old = await connect(fresh);
  try {
    await migrateUp(old, { upTo: '001_baseline' });
    await old.exec(`INSERT INTO departments (name, color) VALUES ('A', '#000000'), ('B', '#000000');
      INSERT INTO employees (first_name, last_name, username, email, job_title, department_id, joining_date)
      SELECT 'F', 'L', 'u' || n, 'u' || n, 'T', 1 + n % 2, '2025-01-01' FROM generate_series(1, 9) n`);
    assert.deepEqual(await migrateUp(old), ['002_add_employee_allocations']);
    assert.deepEqual(await migrateUp(old), []);
    const { rows } = await old.query(`SELECT count(*)::int AS n FROM employees e JOIN employee_allocations a
      ON a.employee_id = e.id AND a.department_id = e.department_id AND a.percentage = 100`);
    assert.equal(rows[0].n, 9);

    await old.exec('UPDATE employee_allocations SET percentage = 40 WHERE employee_id = 1');
    await assert.rejects(migrateDown(old), /1 employees have allocations/);
    await old.exec('UPDATE employee_allocations SET percentage = 100 WHERE employee_id = 1');
    assert.equal(await migrateDown(old), '002_add_employee_allocations');
    assert.deepEqual(await migrateUp(old), ['002_add_employee_allocations']);
  } finally {
    await old.close();
  }
});
