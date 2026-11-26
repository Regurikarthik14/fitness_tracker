import * as activityRepo from '../repositories/activityRepo.js';
import * as participationRepo from '../repositories/participationRepo.js';
import * as challengeRepo from '../repositories/challengeRepo.js';
import { notify } from './notificationService.js';

/**
 * Progress is measured in kilometres: the sum of valid, non-duplicate
 * activities logged by the participant inside the challenge date window.
 */
export function measure(userId, challenge) {
  const totals = activityRepo.progressInWindow(userId, challenge.startDate, challenge.endDate);
  return {
    distance: Math.round(totals.distance * 100) / 100,
    sessions: totals.sessions,
    calories: totals.calories,
  };
}

export function leaderboard(challengeId) {
  const challenge = challengeRepo.findById(challengeId);
  if (!challenge) return null;
  const rows = participationRepo.leaderboard(challengeId);
  const leaderboard = rows.map((row, index) => ({
    rank: index + 1,
    participationId: row.id,
    userId: row.userId,
    name: row.name,
    progress: row.progress,
    remaining: Math.max(0, Math.round((challenge.target - row.progress) * 100) / 100),
    percent: Math.min(100, Math.round((row.progress / challenge.target) * 1000) / 10),
    status: row.status,
    joiningDate: row.joiningDate,
  }));
  return { challenge, leaderboard };
}

/**
 * Recompute one participation and mark it completed (once) when the target is
 * reached. Returns a summary used for toasts and dashboards.
 */
export function recalculateParticipation(participation, challenge) {
  const measured = measure(participation.userId, challenge);
  const wasCompleted = participation.status === 'Completed';
  const completed = measured.distance >= challenge.target;
  const status = completed ? 'Completed' : 'Active';

  if (participation.progress !== measured.distance || participation.status !== status) {
    participationRepo.updateProgress(participation.id, measured.distance, status);
  }

  if (completed && !wasCompleted) {
    notify(
      participation.userId,
      `You completed the challenge "${challenge.name}" with ${measured.distance} km!`,
      'challenge'
    );
  }

  return {
    participationId: participation.id,
    challengeId: challenge.id,
    name: challenge.name,
    progress: measured.distance,
    target: challenge.target,
    remaining: Math.max(0, Math.round((challenge.target - measured.distance) * 100) / 100),
    percent: Math.min(100, Math.round((measured.distance / challenge.target) * 1000) / 10),
    status,
    justCompleted: completed && !wasCompleted,
  };
}

/**
 * FR-ACT-05: recalculate progress for every challenge the user joined.
 * Called on activity create, update and delete. Recalculating completed rows
 * too keeps progress honest when a logged activity is later edited or removed.
 */
export function recalculateForUser(userId) {
  const updates = [];
  for (const participation of participationRepo.allForUser(userId)) {
    const challenge = challengeRepo.findById(participation.challengeId);
    if (!challenge) continue;
    updates.push(recalculateParticipation(participation, challenge));
  }
  return updates;
}
