// server/src/routes/authRoutes.js
// Routes only handle HTTP. They pass the request body to the service.
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createAuthRouter(authService) {
  const router = express.Router();

  router.post('/register', async (req, res, next) => {
    try {
      res.status(201).json(await authService.register(req.body));
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      res.json(await authService.login(req.body));
    } catch (err) {
      next(err);
    }
  });
  router.get('/me', requireAuth, (req, res) => res.json({ userId: req.userId }));
  return router;
}

module.exports = { createAuthRouter };