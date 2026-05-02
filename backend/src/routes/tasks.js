const express = require('express');
const { pool } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/tasks?project_id=X
router.get('/', authenticate, async (req, res) => {
  const { project_id } = req.query;
  try {
    let query, params;
    if (req.user.role === 'admin') {
      query = `SELECT t.*, u.name as assignee_name, u.email as assignee_email,
                p.name as project_name
               FROM tasks t
               LEFT JOIN users u ON t.assigned_to = u.id
               LEFT JOIN projects p ON t.project_id = p.id
               ${project_id ? 'WHERE t.project_id = $1' : ''}
               ORDER BY t.created_at DESC`;
      params = project_id ? [project_id] : [];
    } else {
      query = `SELECT t.*, u.name as assignee_name, u.email as assignee_email,
                p.name as project_name
               FROM tasks t
               LEFT JOIN users u ON t.assigned_to = u.id
               LEFT JOIN projects p ON t.project_id = p.id
               JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = $1
               ${project_id ? 'AND t.project_id = $2' : ''}
               ORDER BY t.created_at DESC`;
      params = project_id ? [req.user.id, project_id] : [req.user.id];
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks — create task (admin only)
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { title, description, project_id, assigned_to, due_date, status } = req.body;
  if (!title || !project_id) return res.status(400).json({ error: 'Title and project_id are required' });
  try {
    const result = await pool.query(
      `INSERT INTO tasks (title, description, project_id, assigned_to, created_by, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [title, description || '', project_id, assigned_to || null, req.user.id, due_date || null, status || 'todo']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/tasks/:id — update task
router.patch('/:id', authenticate, async (req, res) => {
  const { title, description, assigned_to, status, due_date } = req.body;
  try {
    const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (taskResult.rows.length === 0) return res.status(404).json({ error: 'Task not found' });

    const task = taskResult.rows[0];

    // Members can only update status of tasks assigned to them
    if (req.user.role === 'member') {
      if (task.assigned_to !== req.user.id) {
        return res.status(403).json({ error: 'You can only update tasks assigned to you' });
      }
      if (status) {
        await pool.query('UPDATE tasks SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);
        const updated = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
        return res.json(updated.rows[0]);
      }
      return res.status(403).json({ error: 'Members can only update status' });
    }

    // Admin can update anything
    const updated = await pool.query(
      `UPDATE tasks SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        assigned_to = COALESCE($3, assigned_to),
        status = COALESCE($4, status),
        due_date = COALESCE($5, due_date)
       WHERE id = $6 RETURNING *`,
      [title, description, assigned_to, status, due_date, req.params.id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/tasks/:id (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
