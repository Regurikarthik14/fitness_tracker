import { Router } from 'express';
import * as adminService from '../services/adminService.js';
import { requireAdmin } from '../middleware/auth.js';
import { badRequest } from '../utils/errors.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Invalid identifier.');
  return id;
};

adminRouter.get('/stats', (_req, res) => {
  res.json(adminService.stats());
});

adminRouter.get('/users', (_req, res) => {
  res.json({ users: adminService.listUsers() });
});

adminRouter.patch('/users/:id/status', (req, res) => {
  const user = adminService.setUserStatus(parseId(req.params.id), req.body?.accountStatus);
  res.json({ user, message: `Account ${user.accountStatus === 'Active' ? 'activated' : 'deactivated'}.` });
});

adminRouter.get('/challenges', (_req, res) => {
  res.json({ challenges: adminService.listChallenges() });
});

adminRouter.post('/challenges', (req, res) => {
  const challenge = adminService.createChallenge(req.principal.id, req.body);
  res.status(201).json({ challenge, message: 'Challenge created successfully.' });
});

adminRouter.put('/challenges/:id', (req, res) => {
  const challenge = adminService.updateChallenge(parseId(req.params.id), req.body);
  res.json({ challenge, message: 'Challenge updated successfully.' });
});

adminRouter.patch('/challenges/:id/status', (req, res) => {
  const challenge = adminService.setChallengeStatus(parseId(req.params.id), req.body?.status);
  res.json({ challenge, message: `Challenge marked as ${challenge.status.toLowerCase()}.` });
});

adminRouter.get('/challenges/:id/participants', (req, res) => {
  res.json(adminService.challengeParticipants(parseId(req.params.id)));
});

adminRouter.get('/records/activities', (req, res) => {
  res.json({ activities: adminService.listActivities(req.query) });
});
