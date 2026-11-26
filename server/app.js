import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { accountRouter } from './routes/account.js';
import { activitiesRouter } from './routes/activities.js';
import { challengesRouter, metaRouter } from './routes/challenges.js';
import { achievementsRouter, notificationsRouter } from './routes/achievements.js';
import { adminRouter } from './routes/admin.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use('/api/auth', authRouter);
app.use('/api', accountRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/challenges', challengesRouter);
app.use('/api/achievements', achievementsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/admin', adminRouter);
app.use('/api', metaRouter);

app.use('/api', apiNotFound);

const distDir = path.resolve(import.meta.dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use(errorHandler);
