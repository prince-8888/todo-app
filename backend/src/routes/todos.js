import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const PRIORITIES = ['low', 'medium', 'high'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toTodo = (row) => ({ ...row, completed: !!row.completed });

async function findOwned(id, userId) {
  const [rows] = await pool.query('SELECT * FROM todos WHERE id = ? AND user_id = ?', [id, userId]);
  return rows[0];
}

// Validates the fields that were sent. Returns { error } or { values }.
function parseFields(body, { requireTitle }) {
  const values = {};

  if (body.title !== undefined || requireTitle) {
    const title = String(body.title ?? '').trim();
    if (!title) return { error: 'Enter a title for the task' };
    if (title.length > 255) return { error: 'Title must be 255 characters or fewer' };
    values.title = title;
  }
  if (body.description !== undefined) {
    const d = body.description === null ? '' : String(body.description).trim();
    values.description = d || null;
  }
  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) return { error: 'Priority must be low, medium or high' };
    values.priority = body.priority;
  }
  if (body.due_date !== undefined) {
    if (body.due_date === null || body.due_date === '') values.due_date = null;
    else if (DATE_RE.test(body.due_date)) values.due_date = body.due_date;
    else return { error: 'Due date must look like YYYY-MM-DD' };
  }
  if (body.completed !== undefined) {
    values.completed = body.completed ? 1 : 0;
  }
  return { values };
}

// GET /api/todos
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM todos WHERE user_id = ? ORDER BY completed ASC, created_at DESC, id DESC',
      [req.user.id]
    );
    res.json({ todos: rows.map(toTodo) });
  } catch (err) {
    next(err);
  }
});

// POST /api/todos
router.post('/', async (req, res, next) => {
  try {
    const { error, values } = parseFields(req.body, { requireTitle: true });
    if (error) return res.status(400).json({ message: error });

    const [result] = await pool.query(
      `INSERT INTO todos (user_id, title, description, priority, due_date)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, values.title, values.description ?? null, values.priority ?? 'medium', values.due_date ?? null]
    );
    const todo = await findOwned(result.insertId, req.user.id);
    res.status(201).json({ todo: toTodo(todo) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/todos/completed  -> clear all finished tasks
router.delete('/completed', async (req, res, next) => {
  try {
    const [result] = await pool.query('DELETE FROM todos WHERE user_id = ? AND completed = 1', [req.user.id]);
    res.json({ deleted: result.affectedRows });
  } catch (err) {
    next(err);
  }
});

// PUT /api/todos/:id  -> edit any of: title, description, priority, due_date, completed
router.put('/:id', async (req, res, next) => {
  try {
    const existing = await findOwned(req.params.id, req.user.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });

    const { error, values } = parseFields(req.body, { requireTitle: false });
    if (error) return res.status(400).json({ message: error });

    const keys = Object.keys(values);
    if (keys.length) {
      const setSql = keys.map((k) => `${k} = ?`).join(', ');
      await pool.query(`UPDATE todos SET ${setSql} WHERE id = ? AND user_id = ?`, [
        ...keys.map((k) => values[k]),
        req.params.id,
        req.user.id,
      ]);
    }
    const todo = await findOwned(req.params.id, req.user.id);
    res.json({ todo: toTodo(todo) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/todos/:id/toggle  -> flip done / not done
router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const [result] = await pool.query(
      'UPDATE todos SET completed = NOT completed WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Task not found' });
    const todo = await findOwned(req.params.id, req.user.id);
    res.json({ todo: toTodo(todo) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/todos/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.query('DELETE FROM todos WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Task not found' });
    res.json({ deleted: 1 });
  } catch (err) {
    next(err);
  }
});

export default router;
