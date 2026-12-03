// server/src/routes/membershipRoutes.js
const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');
const { AppError } = require('../errors');

// Turns a URL value like "12" into a number, or rejects it.
function parseId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id < 1) throw new AppError('Invalid id', 400);
  return id;
}

function createMembershipRouter(membershipService) {
  const router = express.Router();
  router.use(requireAuth);

  // Join a club with a code.
  router.post('/join', async (req, res, next) => {
    try {
      res.json(await membershipService.joinClub({ code: req.body.code, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: make a new join code for a club.
  router.post('/:clubId/join-code', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      res.json(await membershipService.generateJoinCode({ clubId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: see everyone in the club.
  router.get('/:clubId/members', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      res.json(await membershipService.listMembers({ clubId, userId: req.userId }));
    } catch (err) {
      next(err);
    }
  });

  // Officer: remove a member.
  router.delete('/:clubId/members/:userId', async (req, res, next) => {
    try {
      const clubId = parseId(req.params.clubId);
      const targetUserId = parseId(req.params.userId);
      await membershipService.removeMember({ clubId, userId: req.userId, targetUserId });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createMembershipRouter };