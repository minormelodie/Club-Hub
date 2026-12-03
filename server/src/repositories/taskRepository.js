// server/src/repositories/taskRepository.js
// Repository pattern: all SQL for tasks lives here.
const pool = require('../db/pool');

async function create({ eventId, title, assigneeId, dueDate, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO tasks (event_id, title, assignee_id, due_date, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [eventId, title, assigneeId, dueDate, createdBy]
  );
  return rows[0];
}

// An event's tasks, earliest due date first, with the assignee's name.
async function listByEvent(eventId) {
  const { rows } = await pool.query(
    `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       JOIN users u ON u.id = t.assignee_id
      WHERE t.event_id = $1
      ORDER BY t.due_date ASC, t.id ASC`,
    [eventId]
  );
  return rows;
}

module.exports = { create, listByEvent };