// server/src/routes/myTaskRoutes.js
// Routes for tasks that aren't tied to one club page: your own task list,
// and updating a task by its id.
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

function createMyTaskRouter(taskService) {
  const router = express.Router();
  router.use(requireAuth);

  // Unfinished tasks assigned to the logged-in user, earliest due first.
  router.get('/mine', async (req, res, next) => {
    try {
      res.json(await taskService.listMyTasks(req.userId));
    } catch (err) {
      next(err);
    }
  });

  // Mark a task complete or not complete: { "completed": true }
  router.patch('/:taskId', async (req, res, next) => {
    try {
      const taskId = parseId(req.params.taskId);
      res.json(await taskService.setCompleted({ taskId, userId: req.userId, completed: req.body.completed }));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createMyTaskRouter };