const express = require('express');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard
router.get('/', authenticate, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';

    // Auto-mark overdue tasks
    await pool.query(
      `UPDATE tasks SET status = 'overdue'
       WHERE due_date < CURRENT_DATE AND status NOT IN ('done', 'overdue')`
    );

    let stats = {};

    if (isAdmin) {
      const [projects, tasks, members, overdue, recentTasks] = await Promise.all([
        pool.query('SELECT COUNT(*) FROM projects'),
        pool.query('SELECT COUNT(*) FROM tasks'),
        pool.query('SELECT COUNT(*) FROM users WHERE role = $1', ['member']),
        pool.query("SELECT COUNT(*) FROM tasks WHERE status = 'overdue'"),
        pool.query(
          `SELECT t.*, u.name as assignee_name, p.name as project_name
           FROM tasks t
           LEFT JOIN users u ON t.assigned_to = u.id
           LEFT JOIN projects p ON t.project_id = p.id
           ORDER BY t.created_at DESC LIMIT 5`
        ),
      ]);

      const byStatus = await pool.query(
        `SELECT status, COUNT(*) as count FROM tasks GROUP BY status`
      );

      stats = {
        total_projects: projects.rows[0].count,
        total_tasks: tasks.rows[0].count,
        total_members: members.rows[0].count,
        overdue_tasks: overdue.rows[0].count,
        recent_tasks: recentTasks.rows,
        tasks_by_status: byStatus.rows,
      };
    } else {
      const [myTasks, myProjects, overdue] = await Promise.all([
        pool.query(
          `SELECT t.*, p.name as project_name
           FROM tasks t
           LEFT JOIN projects p ON t.project_id = p.id
           WHERE t.assigned_to = $1
           ORDER BY t.due_date ASC NULLS LAST`,
          [req.user.id]
        ),
        pool.query(
          `SELECT p.* FROM projects p
           JOIN project_members pm ON pm.project_id = p.id
           WHERE pm.user_id = $1`,
          [req.user.id]
        ),
        pool.query(
          `SELECT COUNT(*) FROM tasks WHERE assigned_to = $1 AND status = 'overdue'`,
          [req.user.id]
        ),
      ]);

      const byStatus = await pool.query(
        `SELECT status, COUNT(*) as count FROM tasks WHERE assigned_to = $1 GROUP BY status`,
        [req.user.id]
      );

      stats = {
        my_tasks: myTasks.rows,
        my_projects: myProjects.rows,
        overdue_tasks: overdue.rows[0].count,
        tasks_by_status: byStatus.rows,
        total_tasks: myTasks.rows.length,
        total_projects: myProjects.rows.length,
      };
    }

    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
