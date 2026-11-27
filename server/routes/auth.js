import { Router } from 'express';
import * as authService from '../services/authService.js';
import * as userRepo from '../repositories/userRepo.js';
import { requireAuth } from '../middleware/auth.js';
import { notFound } from '../utils/errors.js';
import { unreadCount } from '../repositories/notificationRepo.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  res.status(201).json(await authService.register(req.body));
});

authRouter.post('/login', async (req, res) => {
  res.json(await authService.login(req.body));
});

authRouter.post('/demo', async (_req, res) => {
  res.json(await authService.demoSession());
});

authRouter.post('/logout', (_req, res) => {
  res.json({ message: 'You have been signed out.' });
});

authRouter.get('/me', requireAuth, (req, res) => {
  if (req.principal.role === 'admin') {
    return res.json({
      user: { ...req.principal, role: 'admin' },
      unreadNotifications: 0,
    });
  }
  const user = userRepo.findById(req.principal.id);
  if (!user) throw notFound('User account not found.');
  return res.json({
    user: { ...userRepo.toPublicUser(user), role: 'user' },
    unreadNotifications: unreadCount(user.user_id),
  });
});

authRouter.post('/forgot-password', (req, res) => {
  res.json(authService.forgotPassword(req.body));
});

authRouter.post('/reset-password', async (req, res) => {
  res.json(await authService.resetPassword(req.body));
});
