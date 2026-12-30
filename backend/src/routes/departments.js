import { Router } from 'express';
import { HttpError } from '../errors.js';
import { departmentSchema, parse, parseId } from '../validation.js';

const SELECT = `
  SELECT d.id, d.name, d.description, d.color,
         (SELECT count(*)::int FROM employee_allocations a WHERE a.department_id = d.id) AS "employeeCount"
  FROM departments d`;

export function departmentRoutes(db) {
  const router = Router();
  const find = async (id) => {
    const { rows } = await db.query(`${SELECT} WHERE d.id = $1`, [id]);
    if (!rows[0]) throw new HttpError(404, 'Department not found');
    return rows[0];
  };

  router.get('/', async (_req, res) => {
    const { rows } = await db.query(`${SELECT} ORDER BY lower(d.name)`);
    res.json(rows);
  });

  router.post('/', async (req, res) => {
    const d = parse(departmentSchema, req.body);
    const { rows } = await db.query(
      'INSERT INTO departments (name, description, color) VALUES ($1, $2, $3) RETURNING id',
      [d.name, d.description, d.color],
    );
    res.status(201).json(await find(rows[0].id));
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const d = parse(departmentSchema, req.body);
    await db.query('UPDATE departments SET name = $1, description = $2, color = $3 WHERE id = $4', [
      d.name, d.description, d.color, id,
    ]);
    res.json(await find(id));
  });

  router.delete('/:id', async (req, res) => {
    const department = await find(parseId(req.params.id));
    const blocked = 'Move its employees to another department first';
    if (department.employeeCount > 0) throw new HttpError(409, blocked);
    try {
      await db.query('DELETE FROM departments WHERE id = $1', [department.id]);
    } catch (err) {
      if (err.code === '23503' || err.code === '23001') throw new HttpError(409, blocked);
      throw err;
    }
    res.status(204).end();
  });

  return router;
}
