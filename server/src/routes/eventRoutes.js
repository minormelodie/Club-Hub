// server/src/routes/eventRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

function createEventRouter(eventService) {
  const router = express.Router();
  router.use(requireAuth);

  // Officer: create an event.
  router.post('/:clubId/events', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      // clubId and userId come after the body so a request can't override them.
      const event = await eventService.createEvent({ ...req.body, clubId, userId: req.userId });
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  });

  // Any member: upcoming events, soonest first.
  router.get('/:clubId/events', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      res.json(await eventService.listUpcoming({ clubId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: edit an event.
  router.put('/:clubId/events/:eventId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await eventService.updateEvent({ ...req.body, clubId, eventId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: delete an event.
  router.delete('/:clubId/events/:eventId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      await eventService.deleteEvent({ clubId, eventId, userId: req.userId });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createEventRouter };