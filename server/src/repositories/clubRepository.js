// server/src/repositories/clubRepository.js
// Repository pattern: all SQL for clubs and memberships lives here.
const pool = require('../db/pool');

// Creating a club takes two inserts: the club, and the creator's officer
// membership. A transaction makes them all-or-nothing, like paying and
// getting a receipt: if the second step fails, the first is undone, so you
// never end up with a club that has no officer.
async function createWithOfficer({ name, description, ownerId }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO clubs (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [name, description, ownerId]
    );
    const club = rows[0];
    await client.query(
      "INSERT INTO memberships (club_id, user_id, role) VALUES ($1, $2, 'officer')",
      [club.id, ownerId]
    );
    await client.query('COMMIT');
    return club;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Every club a user belongs to, with that user's role in each.
async function listByUser(userId) {
  const { rows } = await pool.query(
    `SELECT c.id, c.name, c.description, m.role
       FROM clubs c
       JOIN memberships m ON m.club_id = c.id
      WHERE m.user_id = $1
      ORDER BY c.created_at DESC`,
    [userId]
  );
  return rows;
}

module.exports = { createWithOfficer, listByUser };