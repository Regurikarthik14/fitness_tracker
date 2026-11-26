import * as userRepo from '../repositories/userRepo.js';
import * as challengeRepo from '../repositories/challengeRepo.js';
import * as participationRepo from '../repositories/participationRepo.js';
import * as activityRepo from '../repositories/activityRepo.js';
import * as v from '../utils/validation.js';
import { badRequest, notFound } from '../utils/errors.js';
import { notify } from './notificationService.js';

function normalizeChallenge(payload = {}) {
  const name = v.requiredString(payload.name, 'Challenge name', { min: 3, max: 100 });
  const description = v.requiredString(payload.description, 'Description', { min: 5, max: 1000 });
  const target = v.positiveNumber(payload.target, 'Target');
  const { startDate, endDate } = v.dateRange(payload.startDate, payload.endDate);
  const status = v.oneOf(payload.status || 'Open', 'Status', ['Open', 'Closed']);
  return { name, description, target, startDate, endDate, status };
}

export function createChallenge(adminId, payload) {
  return challengeRepo.createChallenge({ adminId, ...normalizeChallenge(payload) });
}

export function updateChallenge(challengeId, payload) {
  const existing = challengeRepo.findById(challengeId);
  if (!existing) throw notFound('Challenge not found.');
  return challengeRepo.updateChallenge(
    challengeId,
    normalizeChallenge({ ...existing, ...payload })
  );
}

export function setChallengeStatus(challengeId, status) {
  const existing = challengeRepo.findById(challengeId);
  if (!existing) throw notFound('Challenge not found.');
  v.oneOf(status, 'Status', ['Open', 'Closed']);
  return challengeRepo.setStatus(challengeId, status);
}

export function stats() {
  const users = userRepo.countUsers();
  const challenges = challengeRepo.count();
  const participations = participationRepo.countAll();
  const activities = activityRepo.totals();
  return {
    users: { total: users.total || 0, active: users.active || 0 },
    challenges: {
      total: challenges.total || 0,
      open: challenges.open || 0,
      running: challenges.running || 0,
    },
    participations: {
      total: participations.total || 0,
      active: participations.active || 0,
      completed: participations.completed || 0,
    },
    activities: { total: activities.activities || 0, totalDistance: activities.distance || 0 },
  };
}

export const listUsers = () => userRepo.listUsers();

export function setUserStatus(userId, accountStatus) {
  v.oneOf(accountStatus, 'Account status', ['Active', 'Inactive']);
  const user = userRepo.findById(userId);
  if (!user) throw notFound('User not found.');
  const updated = userRepo.updateStatus(userId, accountStatus);
  notify(
    userId,
    accountStatus === 'Active'
      ? 'Your account has been reactivated by an administrator.'
      : 'Your account has been deactivated by an administrator.',
    'account'
  );
  return userRepo.toPublicUser(updated);
}

export function listActivities(query = {}) {
  const type = query.type || undefined;
  const from = query.from ? v.isoDate(query.from, 'From date') : undefined;
  const to = query.to ? v.isoDate(query.to, 'To date') : undefined;
  if (from && to && to < from) throw badRequest('The "to" date cannot be earlier than the "from" date.');
  return activityRepo.listAll({
    userId: query.userId ? v.positiveInt(query.userId, 'User') : undefined,
    type,
    from,
    to,
  });
}

export function listChallenges() {
  return challengeRepo.list();
}

export function challengeParticipants(challengeId) {
  const challenge = challengeRepo.findById(challengeId);
  if (!challenge) throw notFound('Challenge not found.');
  return { challenge, participants: participationRepo.listByChallenge(challengeId) };
}

export { normalizeChallenge };
