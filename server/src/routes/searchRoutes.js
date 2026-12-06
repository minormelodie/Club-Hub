// server/src/routes/searchRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createSearchRouter(searchService) {
  const router = express.Router();
  router.use(requireAuth);

  // GET /api/search?q=fundraiser
  router.get('/', async (req, res, next) => {
    try {
      res.json(await searchService.search({ userId: req.userId, q: req.query.q }));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createSearchRouter };