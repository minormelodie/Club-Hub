// server/src/routes/commentRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

function createCommentRouter(commentService) {
  const router = express.Router();
  router.use(requireAuth);

  // Any member: add a comment. Include "taskId" in the body to comment on a task.
  router.post('/:clubId/events/:eventId/comments', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      // ids come after the body so a request can't override them.
      const comment = await commentService.addComment({ ...req.body, clubId, eventId, userId: req.userId });
      res.status(201).json(comment);
    } catch (err) {
      next(err);
    }
  });

  // Any member: the event's comments, or one task's comments with ?taskId=.
  router.get('/:clubId/events/:eventId/comments', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      const taskId = req.query.taskId === undefined ? null : parseId(req.query.taskId);
      res.json(await commentService.listComments({ clubId, eventId, userId: req.userId, taskId }));
    } catch (err) {
      next(err);
    }
  });

  // The author or an officer: delete a comment.
  router.delete('/:clubId/events/:eventId/comments/:commentId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      const commentId = parseId(req.params.commentId);
      await commentService.deleteComment({ clubId, eventId, commentId, userId: req.userId });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createCommentRouter };