// server/tests/setupEnv.js
// Runs before every test file. It points the app at the TEST database and
// sets known values for the settings the tests rely on.
require('dotenv').config();

// The app reads DATABASE_URL, so swap in the test database. Integration
// tests refuse to run if this is missing (see helpers.js).
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
delete process.env.DB_SSL;

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.CRON_SECRET = 'test-cron-secret';
process.env.SMTP_HOST = ''; // emails print to the console instead of being sent