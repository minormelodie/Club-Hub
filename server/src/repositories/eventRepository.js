// server/src/repositories/eventRepository.js
// Repository pattern: all SQL for events lives here.
const pool = require('../db/pool');

async function create({ clubId, title, eventDate, location, description, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO events (club_id, title, event_date, location, description, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [clubId, title, eventDate, location, description, createdBy]
  );
  return rows[0];
}

// Events that haven't happened yet and aren't archived, soonest first.
async function listUpcoming(clubId) {
  const { rows } = await pool.query(
    `SELECT * FROM events
      WHERE club_id = $1 AND archived = FALSE AND event_date >= NOW()
      ORDER BY event_date ASC`,
    [clubId]
  );
  return rows;
}

// Archived events, most recent first (whatever their date).
async function listArchived(clubId) {
  const { rows } = await pool.query(
    `SELECT * FROM events
      WHERE club_id = $1 AND archived = TRUE
      ORDER BY event_date DESC`,
    [clubId]
  );
  return rows;
}

// Looks up an event inside one club, so an officer of club A can never
// touch an event that belongs to club B.
async function findById(clubId, eventId) {
  const { rows } = await pool.query('SELECT * FROM events WHERE id = $1 AND club_id = $2', [eventId, clubId]);
  return rows[0] || null;
}

async function update(eventId, { title, eventDate, location, description }) {
  const { rows } = await pool.query(
    `UPDATE events
        SET title = $1, event_date = $2, location = $3, description = $4
      WHERE id = $5
      RETURNING *`,
    [title, eventDate, location, description, eventId]
  );
  return rows[0];
}

async function setArchived(eventId, archived) {
  const { rows } = await pool.query('UPDATE events SET archived = $1 WHERE id = $2 RETURNING *', [
    archived,
    eventId,
  ]);
  return rows[0];
}

async function remove(eventId) {
  await pool.query('DELETE FROM events WHERE id = $1', [eventId]);
}

module.exports = { create, listUpcoming, listArchived, findById, update, setArchived, remove };