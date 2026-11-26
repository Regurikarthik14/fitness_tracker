import { Router } from 'express';
import * as authService from '../services/authService.js';
import * as activityService from '../services/activityService.js';
import * as challengeService from '../services/challengeService.js';
import * as achievementService from '../services/achievementService.js';
import * as notificationService from '../services/notificationService.js';
import { requireUser } from '../middleware/auth.js';

export const accountRouter = Router();

accountRouter.get('/profile', requireUser, (req, res) => {
  res.json(authService.profile(req.principal.id));
});

accountRouter.patch('/profile', requireUser, (req, res) => {
  res.json({ user: authService.updateProfile(req.principal.id, req.body), message: 'Profile updated.' });
});

accountRouter.put('/profile/password', requireUser, async (req, res) => {
  res.json(await authService.changePassword(req.principal.id, req.body));
});

accountRouter.get('/dashboard', requireUser, (req, res) => {
  const userId = req.principal.id;
  const challengeSummary = challengeService.dashboard(userId);
  res.json({
    stats: {
      ...activityService.summary(userId),
      activeChallenges: challengeSummary.activeChallenges.length,
      completedChallenges: challengeSummary.completedChallenges.length,
    },
    activeChallenges: challengeSummary.activeChallenges,
    completedChallenges: challengeSummary.completedChallenges,
    recentActivities: activityService.history(userId, {}).slice(0, 5),
    achievements: achievementService.listForUser(userId).slice(0, 4),
    notifications: notificationService.list(userId).slice(0, 5),
    unreadNotifications: notificationService.unread(userId),
  });
});
