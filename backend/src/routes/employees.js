import { Router } from 'express';
import { HttpError } from '../errors.js';
import { employeeSchema, listSchema, parse, parseId } from '../validation.js';

// "department" (the largest allocation) is only for the website version from before
// allocations. Remove it, and department_id below, in the clean-up release.
const SELECT = `
  SELECT e.id,
         'EMP-' || CASE WHEN e.id < 10000 THEN lpad(e.id::text, 4, '0') ELSE e.id::text END AS code,
         e.first_name AS "firstName", e.last_name AS "lastName",
         e.username, e.email, e.phone, e.job_title AS "jobTitle",
         to_char(e.joining_date, 'YYYY-MM-DD') AS "joiningDate", e.status,
         a.list AS allocations, a.list -> 0 -> 'department' AS department
  FROM employees e
  CROSS JOIN LATERAL (
    SELECT coalesce(json_agg(json_build_object(
             'department', json_build_object('id', d.id, 'name', d.name, 'color', d.color),
             'percentage', ea.percentage
           ) ORDER BY ea.percentage DESC, d.id), '[]') AS list
    FROM employee_allocations ea JOIN departments d ON d.id = ea.department_id
    WHERE ea.employee_id = e.id
  ) a`;

const values = (e, departmentId) => [
  e.firstName, e.lastName, e.username, e.email, e.phone, e.jobTitle, departmentId, e.joiningDate, e.status,
];

const largest = (allocations) =>
  allocations.toSorted((a, b) => b.percentage - a.percentage || a.departmentId - b.departmentId)[0].departmentId;

async function find(db, id) {
  const { rows } = await db.query(`${SELECT} WHERE e.id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Employee not found');
  return rows[0];
}

async function saveAllocations(tx, employeeId, allocations) {
  await tx.query('DELETE FROM employee_allocations WHERE employee_id = $1', [employeeId]);
  await tx.query(
    `INSERT INTO employee_allocations (employee_id, department_id, percentage)
     SELECT $1, a."departmentId", a.percentage
     FROM json_to_recordset($2::json) AS a ("departmentId" int, percentage int)`,
    [employeeId, JSON.stringify(allocations)],
  );
}

export function employeeRoutes(db) {
  const router = Router();

  // The foreign keys guard the data; this turns their error into a field message.
  const save = async (input, work) => {
    try {
      return await db.transaction(work);
    } catch (err) {
      if (err.code !== '23503') throw err;
      const message = 'One of these departments no longer exists';
      throw new HttpError(400, message, { [input.allocations ? 'allocations' : 'departmentId']: message });
    }
  };

  router.get('/', async (req, res) => {
    const { search, departmentId, status, page, pageSize } = parse(listSchema, req.query);
    const params = [];
    const where = [];
    const bind = (value) => `$${params.push(value)}`;
    if (search) {
      const p = bind(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
      where.push(`(e.first_name || ' ' || e.last_name ILIKE ${p} OR e.username ILIKE ${p}
                   OR e.email ILIKE ${p} OR e.job_title ILIKE ${p})`);
    }
    if (departmentId) {
      where.push(`EXISTS (SELECT 1 FROM employee_allocations f
                          WHERE f.employee_id = e.id AND f.department_id = ${bind(departmentId)})`);
    }
    if (status) where.push(`e.status = ${bind(status)}`);
    const filter = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const total = await db.query(`SELECT count(*)::int AS n FROM employees e ${filter}`, params);
    const limit = bind(pageSize);
    const offset = bind((page - 1) * pageSize);
    const { rows } = await db.query(
      `${SELECT} ${filter} ORDER BY e.joining_date DESC, e.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params,
    );
    res.json({ items: rows, total: total.rows[0].n, page, pageSize });
  });

  router.get('/:id', async (req, res) => res.json(await find(db, parseId(req.params.id))));

  router.post('/', async (req, res) => {
    const e = parse(employeeSchema, req.body);
    const allocations = e.allocations ?? [{ departmentId: e.departmentId, percentage: 100 }];
    const created = await save(e, async (tx) => {
      const { rows } = await tx.query(
        `INSERT INTO employees
           (first_name, last_name, username, email, phone, job_title, department_id, joining_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        values(e, largest(allocations)),
      );
      await saveAllocations(tx, rows[0].id, allocations);
      return find(tx, rows[0].id);
    });
    res.status(201).json(created);
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const e = parse(employeeSchema, req.body);
    const updated = await save(e, async (tx) => {
      await tx.query('SELECT 1 FROM employees WHERE id = $1 FOR UPDATE', [id]);
      const current = await find(tx, id);
      let { allocations } = e;
      if (!allocations) {
        // The old website sends one department. If it didn't change it, keep the split.
        allocations = e.departmentId === current.department?.id
          ? current.allocations.map((a) => ({ departmentId: a.department.id, percentage: a.percentage }))
          : [{ departmentId: e.departmentId, percentage: 100 }];
      }
      await tx.query(
        `UPDATE employees SET first_name = $1, last_name = $2, username = $3, email = $4, phone = $5,
           job_title = $6, department_id = $7, joining_date = $8, status = $9, updated_at = now()
         WHERE id = $10`,
        [...values(e, largest(allocations)), id],
      );
      await saveAllocations(tx, id, allocations);
      return find(tx, id);
    });
    res.json(updated);
  });

  router.delete('/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const { rows } = await db.query('DELETE FROM employees WHERE id = $1 RETURNING id', [id]);
    if (!rows[0]) throw new HttpError(404, 'Employee not found');
    res.status(204).end();
  });

  return router;
}
