// server/src/routes/internalRoutes.js
// For schedulers, not people. A scheduler calls this to run the reminder
// job, which is how reminders still go out when the free server has been
// asleep. It needs the CRON_SECRET; without one set, it does not exist.
const crypto = require('crypto');
const express = require('express');
const { AppError } = require('../errors');

function createInternalRouter(reminderService, cronSecret) {
  const router = express.Router();

  router.post('/send-reminders', async (req, res, next) => {
    try {
      if (!cronSecret) throw new AppError('Not found', 404);

      // timingSafeEqual compares in constant time, so response speed can't
      // be used to guess the secret. It needs equal lengths, so check that first.
      const supplied = Buffer.from(String(req.get('x-cron-secret') || ''));
      const expected = Buffer.from(cronSecret);
      if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
        throw new AppError('Unauthorized', 401);
      }

      res.json(await reminderService.sendDueSoonReminders());
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createInternalRouter };