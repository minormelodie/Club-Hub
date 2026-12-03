// server/src/routes/clubRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createClubRouter(clubService) {
  const router = express.Router();
  router.use(requireAuth); // every club route needs a logged-in user

  router.post('/', async (req, res, next) => {
    try {
      // ownerId comes from the login token, never from the request body.
      const club = await clubService.createClub({ ...req.body, ownerId: req.userId });
      res.status(201).json(club);
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      res.json(await clubService.listMyClubs(req.userId));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createClubRouter };