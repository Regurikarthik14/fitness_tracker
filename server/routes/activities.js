import { Router } from 'express';
import * as activityService from '../services/activityService.js';
import { requireUser } from '../middleware/auth.js';

export const activitiesRouter = Router();

activitiesRouter.use(requireUser);

activitiesRouter.get('/', (req, res) => {
  res.json({
    activities: activityService.history(req.principal.id, req.query),
    summary: activityService.summary(req.principal.id),
  });
});

activitiesRouter.post('/', (req, res) => {
  const result = activityService.create(req.principal.id, req.body);
  res.status(201).json({
    ...result,
    message: `Activity logged. ${result.progressUpdates.length ? 'Challenge progress updated.' : ''}`.trim(),
  });
});

activitiesRouter.put('/:id', (req, res) => {
  const result = activityService.update(req.principal.id, Number(req.params.id), req.body);
  res.json({ ...result, message: 'Activity updated and progress recalculated.' });
});

activitiesRouter.delete('/:id', (req, res) => {
  const result = activityService.remove(req.principal.id, Number(req.params.id));
  res.json({ ...result, message: 'Activity deleted and progress recalculated.' });
});
