// server/src/routes/attachmentRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

function createAttachmentRouter(attachmentService) {
  const router = express.Router();
  router.use(requireAuth);

  // Any member: add a link and note to an event.
  router.post('/:clubId/events/:eventId/attachments', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      // ids come after the body so a request can't override them.
      const attachment = await attachmentService.addAttachment({
        ...req.body,
        clubId,
        eventId,
        userId: req.userId,
      });
      res.status(201).json(attachment);
    } catch (err) {
      next(err);
    }
  });

  // Any member: the event's links.
  router.get('/:clubId/events/:eventId/attachments', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      res.json(await attachmentService.listAttachments({ clubId, eventId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // The author or an officer: remove a link.
  router.delete('/:clubId/events/:eventId/attachments/:attachmentId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const eventId = parseId(req.params.eventId);
      const attachmentId = parseId(req.params.attachmentId);
      await attachmentService.deleteAttachment({ clubId, eventId, attachmentId, userId: req.userId });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAttachmentRouter };