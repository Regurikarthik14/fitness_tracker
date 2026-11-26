import { Router } from 'express';
import * as challengeService from '../services/challengeService.js';
import { requireAuth, requireUser } from '../middleware/auth.js';
import { badRequest } from '../utils/errors.js';
import { activityTypes } from '../db/index.js';

export const challengesRouter = Router();

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Invalid challenge identifier.');
  return id;
}

challengesRouter.get('/', requireAuth, (req, res) => {
  if (req.principal.role === 'admin') {
    return res.json({ challenges: challengeService.listForUser(0) });
  }
  return res.json({ challenges: challengeService.listForUser(req.principal.id) });
});

challengesRouter.get('/mine', requireUser, (req, res) => {
  res.json({ challenges: challengeService.mine(req.principal.id) });
});

challengesRouter.get('/:id', requireAuth, (req, res) => {
  res.json(challengeService.detail(req.principal.id, parseId(req.params.id)));
});

challengesRouter.get('/:id/leaderboard', requireAuth, (req, res) => {
  res.json(challengeService.leaderboard(parseId(req.params.id)));
});

challengesRouter.post('/:id/join', requireUser, (req, res) => {
  const result = challengeService.join(req.principal.id, parseId(req.params.id));
  res.status(201).json({
    ...result,
    message: `You joined "${result.challenge.name}". Existing activities in the challenge window count toward your progress.`,
  });
});

export const metaRouter = Router();

metaRouter.get('/activity-types', requireAuth, (_req, res) => {
  res.json({ activityTypes: activityTypes() });
});

metaRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Fitness Challenge Tracker API' });
});
