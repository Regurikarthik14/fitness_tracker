import * as achievementRepo from '../repositories/achievementRepo.js';
import * as activityRepo from '../repositories/activityRepo.js';
import * as participationRepo from '../repositories/participationRepo.js';
import { notify } from './notificationService.js';

/**
 * Add a rule here to introduce a new badge; no other module needs to change.
 * `when` receives the user's aggregate statistics.
 */
export const ACHIEVEMENT_RULES = [
  {
    name: 'First Activity Logged',
    description: 'Logged your very first fitness activity.',
    when: (stats) => stats.activityCount >= 1,
  },
  {
    name: '10 Activities',
    description: 'Logged 10 fitness activities.',
    when: (stats) => stats.activityCount >= 10,
  },
  {
    name: '100 km Milestone',
    description: 'Covered a total of 100 km across all activities.',
    when: (stats) => stats.totalDistance >= 100,
  },
  {
    name: '500 km Milestone',
    description: 'Covered a total of 500 km across all activities.',
    when: (stats) => stats.totalDistance >= 500,
  },
  {
    name: 'Challenge Completed',
    description: 'Reached the target of a fitness challenge.',
    when: (stats) => stats.completedChallenges >= 1,
  },
];

function statsFor(userId) {
  const totals = activityRepo.totalsForUser(userId);
  return {
    activityCount: totals.activities,
    totalDistance: totals.distance,
    totalCalories: totals.calories,
    completedChallenges: participationRepo.completedCountForUser(userId),
  };
}

/** Award every newly satisfied badge. Safe to call after any data change. */
export function evaluate(userId) {
  const stats = statsFor(userId);
  const awarded = [];
  for (const rule of ACHIEVEMENT_RULES) {
    try {
      if (!rule.when(stats)) continue;
      if (achievementRepo.findByName(userId, rule.name)) continue;
      const achievement = achievementRepo.create({
        userId,
        name: rule.name,
        description: rule.description,
        dateEarned: new Date().toISOString(),
      });
      notify(userId, `Achievement unlocked: ${rule.name} — ${rule.description}`, 'achievement');
      awarded.push(achievement);
    } catch (error) {
      console.error(`[achievement] could not award "${rule.name}":`, error.message);
    }
  }
  return awarded;
}

export const listForUser = (userId) => achievementRepo.listByUser(userId);
export const countForUser = (userId) => achievementRepo.countByUser(userId);
