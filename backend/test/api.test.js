import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createDb } from '../src/db.js';

let db, server, base, token, departments;

async function call(method, path, body, auth = token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(auth && { authorization: `Bearer ${auth}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

const asha = () => ({
  firstName: 'Asha', lastName: 'Verma', username: 'Asha.Verma', email: 'asha@example.com',
  phone: '+91 98765 43210', jobTitle: 'Backend engineer', departmentId: departments[0].id, joiningDate: '2027-01-04',
});

before(async () => {
  // TEST_DATABASE_URL lets the same tests run against a real Postgres server.
  db = await createDb({ databaseUrl: process.env.TEST_DATABASE_URL ?? '', dataDir: '' });
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
  token = (await call('POST', '/auth/login', { username: 'admin', password: 'admin123' }, null)).body.token;
  departments = (await call('GET', '/departments')).body;
});
after(async () => {
  server.closeAllConnections();
  server.close();
  await db.close();
});

test('needs a valid sign-in', async () => {
  assert.equal((await call('GET', '/employees', null, null)).status, 401);
  assert.equal((await call('GET', '/employees', null, 'nonsense')).status, 401);
  assert.equal((await call('POST', '/auth/login', { username: 'admin', password: 'no' }, null)).status, 401);
});

test('starts with departments', () => assert.equal(departments.length, 4));

test('onboards, edits, finds and removes an employee', async () => {
  const created = await call('POST', '/employees', asha());
  assert.equal(created.status, 201);
  assert.match(created.body.code, /^EMP-\d{4}$/);
  assert.equal(created.body.username, 'asha.verma');
  assert.equal(created.body.joiningDate, '2027-01-04');
  assert.equal(created.body.department.name, departments[0].name);
  const { id } = created.body;

  const duplicate = await call('POST', '/employees', { ...asha(), email: 'other@example.com' });
  assert.equal(duplicate.status, 409);
  assert.ok(duplicate.body.fields.username);

  assert.equal((await call('GET', '/employees?search=asha%20ver')).body.total, 1);
  assert.equal((await call('GET', '/employees?search=%25')).body.total, 0);
  assert.equal((await call('GET', `/employees?departmentId=${departments[1].id}`)).body.total, 0);

  const moved = await call('PUT', `/employees/${id}`, { ...asha(), departmentId: departments[1].id, status: 'left' });
  assert.equal(moved.body.department.id, departments[1].id);
  assert.equal(moved.body.status, 'left');

  assert.equal((await call('DELETE', `/departments/${departments[1].id}`)).status, 409);
  assert.equal((await call('DELETE', `/employees/${id}`)).status, 204);
  assert.equal((await call('GET', `/employees/${id}`)).status, 404);
});

test('explains what is wrong with a bad employee', async () => {
  const { status, body } = await call('POST', '/employees', { ...asha(), email: 'nope', joiningDate: '2027-02-31', username: 'a b' });
  assert.equal(status, 400);
  assert.deepEqual(Object.keys(body.fields).sort(), ['email', 'joiningDate', 'username']);
  const missing = await call('POST', '/employees', { ...asha(), departmentId: 99999 });
  assert.equal(missing.status, 400);
  assert.ok(missing.body.fields.departmentId);
});

test('creates, renames and removes a department', async () => {
  const input = { name: 'Legal', description: '', color: '#445566' };
  const { status, body } = await call('POST', '/departments', input);
  assert.equal(status, 201);
  assert.equal((await call('POST', '/departments', { ...input, name: 'legal' })).status, 409);
  assert.equal((await call('PUT', `/departments/${body.id}`, { ...input, name: 'Legal and risk' })).body.name, 'Legal and risk');
  assert.equal((await call('DELETE', `/departments/${body.id}`)).status, 204);
});
