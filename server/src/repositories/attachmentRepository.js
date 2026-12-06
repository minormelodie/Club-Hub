// server/src/repositories/attachmentRepository.js
// Repository pattern: all SQL for event links and notes lives here.
const pool = require('../db/pool');

async function create({ eventId, title, url, note, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO attachments (event_id, title, url, note, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [eventId, title, url, note, createdBy]
  );
  return rows[0];
}

// An event's links, newest first, with the name of whoever added each one.
async function listByEvent(eventId) {
  const { rows } = await pool.query(
    `SELECT a.*, u.name AS added_by_name
       FROM attachments a
       JOIN users u ON u.id = a.created_by
      WHERE a.event_id = $1
      ORDER BY a.created_at DESC, a.id DESC`,
    [eventId]
  );
  return rows;
}

// One attachment, plus the club it belongs to (found through its event).
async function findById(attachmentId) {
  const { rows } = await pool.query(
    `SELECT a.*, e.club_id
       FROM attachments a
       JOIN events e ON e.id = a.event_id
      WHERE a.id = $1`,
    [attachmentId]
  );
  return rows[0] || null;
}

async function remove(attachmentId) {
  await pool.query('DELETE FROM attachments WHERE id = $1', [attachmentId]);
}

module.exports = { create, listByEvent, findById, remove };