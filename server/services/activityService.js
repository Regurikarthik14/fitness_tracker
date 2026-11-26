import { activityTypes } from '../db/index.js';
import * as activityRepo from '../repositories/activityRepo.js';
import * as v from '../utils/validation.js';
import { badRequest, conflict, notFound, forbidden } from '../utils/errors.js';
import { recalculateForUser } from './progressService.js';
import { evaluate } from './achievementService.js';

const typeNames = () => activityTypes().map((type) => type.name);

function normalize(payload = {}) {
  const allowed = typeNames();
  const activityType = v.oneOf(payload.activityType, 'Activity type', allowed);
  const date = v.isoDate(payload.date);
  const duration = v.positiveInt(payload.duration, 'Duration', { max: 1440 });
  const distance = v.nonNegativeNumber(payload.distance, 'Distance');
  const calories = v.nonNegativeNumber(payload.calories, 'Calories');

  const type = activityTypes().find((t) => t.name === activityType);
  if (type?.distance_based && distance <= 0) {
    throw badRequest(`Distance must be greater than 0 for ${activityType} activities.`);
  }
  return { activityType, date, duration, distance, calories };
}

function evaluateAndRecalculate(userId) {
  const progressUpdates = recalculateForUser(userId);
  const achievements = evaluate(userId);
  return { progressUpdates, achievements };
}

export function create(userId, payload) {
  const input = normalize(payload);
  if (activityRepo.duplicateExists({ userId, ...input })) {
    throw conflict('This activity is already logged. Duplicate records are not counted twice.');
  }
  try {
    const activity = activityRepo.createActivity({ userId, ...input });
    const recalculated = evaluateAndRecalculate(userId);
    return { activity, ...recalculated };
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      throw conflict('This activity is already logged. Duplicate records are not counted twice.');
    }
    throw error;
  }
}

export function update(userId, activityId, payload) {
  const existing = activityRepo.findById(activityId);
  if (!existing) throw notFound('Activity not found.');
  if (existing.userId !== userId) throw forbidden('You can only edit your own activities.');

  const input = normalize(payload);
  if (activityRepo.duplicateExists({ userId, ...input }, activityId)) {
    throw conflict('Another identical activity already exists for that date.');
  }
  try {
    const activity = activityRepo.updateActivity(activityId, input);
    const recalculated = evaluateAndRecalculate(userId);
    return { activity, ...recalculated };
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      throw conflict('Another identical activity already exists for that date.');
    }
    throw error;
  }
}

export function remove(userId, activityId) {
  const existing = activityRepo.findById(activityId);
  if (!existing) throw notFound('Activity not found.');
  if (existing.userId !== userId) throw forbidden('You can only delete your own activities.');
  activityRepo.deleteActivity(activityId);
  return { activityId, ...evaluateAndRecalculate(userId) };
}

export function history(userId, query = {}) {
  const type = query.type ? v.oneOf(query.type, 'Activity type', typeNames()) : undefined;
  const from = query.from ? v.isoDate(query.from, 'From date') : undefined;
  const to = query.to ? v.isoDate(query.to, 'To date') : undefined;
  if (from && to && to < from) throw badRequest('The "to" date cannot be earlier than the "from" date.');
  return activityRepo.listByUser(userId, { type, from, to });
}

export function summary(userId) {
  return activityRepo.totalsForUser(userId);
}

export { normalize as normalizeActivity };
