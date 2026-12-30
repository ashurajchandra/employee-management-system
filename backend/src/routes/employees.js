import { Router } from 'express';
import { HttpError } from '../errors.js';
import { employeeSchema, listSchema, parse, parseId } from '../validation.js';

const SELECT = `
  SELECT e.id,
         'EMP-' || CASE WHEN e.id < 10000 THEN lpad(e.id::text, 4, '0') ELSE e.id::text END AS code,
         e.first_name AS "firstName", e.last_name AS "lastName",
         e.username, e.email, e.phone, e.job_title AS "jobTitle",
         to_char(e.joining_date, 'YYYY-MM-DD') AS "joiningDate", e.status,
         json_build_object('id', d.id, 'name', d.name, 'color', d.color) AS department
  FROM employees e JOIN departments d ON d.id = e.department_id`;

const values = (e) => [
  e.firstName, e.lastName, e.username, e.email, e.phone, e.jobTitle, e.departmentId, e.joiningDate, e.status,
];

export function employeeRoutes(db) {
  const router = Router();
  const find = async (id) => {
    const { rows } = await db.query(`${SELECT} WHERE e.id = $1`, [id]);
    if (!rows[0]) throw new HttpError(404, 'Employee not found');
    return rows[0];
  };

  // The foreign key guards the data; this turns its error into a field message.
  const save = async (sql, params) => {
    try {
      return await db.query(sql, params);
    } catch (err) {
      if (err.code !== '23503') throw err;
      const message = 'This department no longer exists';
      throw new HttpError(400, message, { departmentId: message });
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
    if (departmentId) where.push(`e.department_id = ${bind(departmentId)}`);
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

  router.get('/:id', async (req, res) => res.json(await find(parseId(req.params.id))));

  router.post('/', async (req, res) => {
    const e = parse(employeeSchema, req.body);
    const { rows } = await save(
      `INSERT INTO employees
         (first_name, last_name, username, email, phone, job_title, department_id, joining_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      values(e),
    );
    res.status(201).json(await find(rows[0].id));
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const e = parse(employeeSchema, req.body);
    await save(
      `UPDATE employees SET first_name = $1, last_name = $2, username = $3, email = $4, phone = $5,
         job_title = $6, department_id = $7, joining_date = $8, status = $9, updated_at = now()
       WHERE id = $10`,
      [...values(e), id],
    );
    res.json(await find(id));
  });

  router.delete('/:id', async (req, res) => {
    const { id } = await find(parseId(req.params.id));
    await db.query('DELETE FROM employees WHERE id = $1', [id]);
    res.status(204).end();
  });

  return router;
}
