// server/src/db/pool.js
// Repository pattern support: one shared connection pool, configured by
// environment variables so the same code runs locally and on Render.
const { Pool } = require('pg');

module.exports = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});