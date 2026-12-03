// server/src/repositories/userRepository.js
// Repository pattern: all SQL for users lives here. Services call these
// functions and never write queries themselves.
const pool = require('../db/pool');

async function create({ email, passwordHash, name }) {
  const { rows } = await pool.query(
    'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email, name',
    [email, passwordHash, name]
  );
  return rows[0];
}

async function findByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

module.exports = { create, findByEmail };