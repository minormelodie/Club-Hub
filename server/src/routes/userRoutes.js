// server/src/routes/userRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createUserRouter(userService) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/me/settings', async (req, res, next) => {
    try {
      res.json(await userService.getSettings(req.userId));
    } catch (err) {
      next(err);
    }
  });

  // { "remindersEnabled": false }
  router.patch('/me/settings', async (req, res, next) => {
    try {
      res.json(await userService.updateSettings({ userId: req.userId, remindersEnabled: req.body.remindersEnabled }));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createUserRouter };