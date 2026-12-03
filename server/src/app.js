// server/src/app.js
// Wires the layers together: repository -> service -> routes.
const express = require('express');
const cors = require('cors');
const userRepository = require('./repositories/userRepository');
const clubRepository = require('./repositories/clubRepository');
const membershipRepository = require('./repositories/membershipRepository');
const { createAuthService } = require('./services/authService');
const { createClubService } = require('./services/clubService');
const { createMembershipService } = require('./services/membershipService');
const { createAuthRouter } = require('./routes/authRoutes');
const { createClubRouter } = require('./routes/clubRoutes');
const { createMembershipRouter } = require('./routes/membershipRoutes');

const authService = createAuthService(userRepository, process.env.JWT_SECRET);
const clubService = createClubService(clubRepository);
const membershipService = createMembershipService(membershipRepository);

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', createAuthRouter(authService));
app.use('/api/clubs', createClubRouter(clubService));
app.use('/api/clubs', createMembershipRouter(membershipService));

// Turns thrown errors into JSON responses.
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});

module.exports = app;