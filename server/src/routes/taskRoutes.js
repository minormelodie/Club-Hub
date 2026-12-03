// server/src/routes/taskRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

function createTaskRouter(taskService) {
  const router = express.Router();
  router.use(requireAuth);

  // Officer: add a task to an event.
  router.post('/:clubId/events/:eventId/tasks', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      // ids come after the body so a request can't override them.
      const task = await taskService.createTask({ ...req.body, clubId, eventId, userId: req.userId });
      res.status(201).json(task);
    } catch (err) {
      next(err);
    }
  });

  // Any member: the event's tasks and progress.
  router.get('/:clubId/events/:eventId/tasks', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await taskService.listTasks({ clubId, eventId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createTaskRouter };