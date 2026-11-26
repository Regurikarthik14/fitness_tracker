import { Router } from 'express';
import * as achievementService from '../services/achievementService.js';
import * as notificationService from '../services/notificationService.js';
import { requireUser } from '../middleware/auth.js';
import { badRequest } from '../utils/errors.js';

export const achievementsRouter = Router();
achievementsRouter.use(requireUser);

achievementsRouter.get('/', (req, res) => {
  res.json({
    achievements: achievementService.listForUser(req.principal.id),
    available: achievementService.ACHIEVEMENT_RULES.map(({ name, description }) => ({ name, description })),
  });
});

export const notificationsRouter = Router();
notificationsRouter.use(requireUser);

notificationsRouter.get('/', (req, res) => {
  res.json({
    notifications: notificationService.list(req.principal.id),
    unread: notificationService.unread(req.principal.id),
  });
});

notificationsRouter.patch('/:id/read', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Invalid notification identifier.');
  const updated = notificationService.markRead(req.principal.id, id);
  res.json({ updated, message: updated ? 'Marked as read.' : 'Notification not found.' });
});

notificationsRouter.post('/read-all', (req, res) => {
  const updated = notificationService.markAllRead(req.principal.id);
  res.json({ updated, message: 'All notifications marked as read.' });
});
