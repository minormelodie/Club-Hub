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

  // Any member: archived events. This must stay ABOVE the :eventId route
  // below, or "archived" would be read as an event id.
  router.get('/:clubId/events/archived', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      res.json(await eventService.listArchived({ clubId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Any member: one event, including past and archived ones.
  router.get('/:clubId/events/:eventId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await eventService.getEvent({ clubId, eventId, userId: req.userId }));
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

  // Officer: archive an event (hides it from the upcoming list).
  router.post('/:clubId/events/:eventId/archive', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await eventService.archiveEvent({ clubId, eventId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: bring an archived event back.
  router.post('/:clubId/events/:eventId/restore', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await eventService.restoreEvent({ clubId, eventId, userId: req.userId }));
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