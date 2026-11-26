import * as challengeRepo from '../repositories/challengeRepo.js';
import * as participationRepo from '../repositories/participationRepo.js';
import * as v from '../utils/validation.js';
import { conflict, notFound } from '../utils/errors.js';
import { notify } from './notificationService.js';
import { recalculateForUser, leaderboard as buildLeaderboard, recalculateParticipation } from './progressService.js';
import { evaluate } from './achievementService.js';

function phase(challenge, today) {
  if (challenge.status === 'Closed') return 'Closed';
  if (today < challenge.startDate) return 'Upcoming';
  if (today > challenge.endDate) return 'Ended';
  return 'Running';
}

export function listForUser(userId) {
  const today = v.todayISO();
  return challengeRepo.list().map((challenge) => {
    const participation = participationRepo.find(userId, challenge.id);
    const percent = participation
      ? Math.min(100, Math.round((participation.progress / challenge.target) * 1000) / 10)
      : 0;
    return {
      ...challenge,
      phase: phase(challenge, today),
      joined: Boolean(participation),
      myProgress: participation?.progress ?? 0,
      myStatus: participation?.status ?? null,
      percent,
      remaining: participation ? Math.max(0, Math.round((challenge.target - participation.progress) * 100) / 100) : challenge.target,
      canJoin:
        challenge.status === 'Open' &&
        today >= challenge.startDate &&
        today <= challenge.endDate &&
        !participation,
    };
  });
}

export function join(userId, challengeId) {
  const challenge = challengeRepo.findById(challengeId);
  if (!challenge) throw notFound('Challenge not found.');
  if (challenge.status !== 'Open') throw conflict('This challenge is closed and no longer accepting participants.');
  const today = v.todayISO();
  if (today < challenge.startDate) {
    throw conflict(`This challenge has not started yet. It opens on ${challenge.startDate}.`);
  }
  if (today > challenge.endDate) throw conflict('This challenge has already ended.');
  if (participationRepo.find(userId, challengeId)) {
    throw conflict('You have already joined this challenge.');
  }

  let participation;
  try {
    participation = participationRepo.createParticipation({
      userId,
      challengeId,
      joiningDate: today,
      progress: 0,
      status: 'Active',
    });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      throw conflict('You have already joined this challenge.');
    }
    throw error;
  }

  notify(userId, `You joined the challenge "${challenge.name}". Target: ${challenge.target} km.`, 'challenge');

  const summary = recalculateParticipation(
    {
      id: participation.participation_id,
      userId,
      progress: 0,
      status: 'Active',
    },
    challenge
  );
  const achievements = evaluate(userId);

  return { participation: summary, challenge, achievements };
}

export function mine(userId) {
  return participationRepo.listByUser(userId).map((row) => {
    const progress = Math.round(row.progress * 100) / 100;
    return {
      ...row,
      progress,
      remaining: Math.max(0, Math.round((row.target - progress) * 100) / 100),
      percent: Math.min(100, Math.round((progress / row.target) * 1000) / 10),
      phase: phase(row, v.todayISO()),
    };
  });
}

export function activeSummary(userId) {
  return mine(userId).filter((item) => item.status === 'Active');
}

export function leaderboard(challengeId) {
  const result = buildLeaderboard(challengeId);
  if (!result) throw notFound('Challenge not found.');
  return result;
}

export function detail(userId, challengeId) {
  const challenge = challengeRepo.findById(challengeId);
  if (!challenge) throw notFound('Challenge not found.');
  const participation = participationRepo.find(userId, challengeId);
  const { leaderboard } = buildLeaderboard(challengeId);
  return {
    ...challenge,
    phase: phase(challenge, v.todayISO()),
    joined: Boolean(participation),
    myParticipation: participation && {
      progress: Math.round(participation.progress * 100) / 100,
      status: participation.status,
      joiningDate: participation.joining_date,
    },
    leaderboard,
  };
}

export function dashboard(userId) {
  const challenges = mine(userId);
  const active = challenges.filter((c) => c.status === 'Active');
  const completed = challenges.filter((c) => c.status === 'Completed');
  return {
    activeChallenges: active,
    completedChallenges: completed,
    totals: participationRepo.countAll(),
  };
}

export function recalculateAllActive(userId) {
  const updates = recalculateForUser(userId);
  const achievements = evaluate(userId);
  return { updates, achievements };
}

export { phase as challengePhase };
