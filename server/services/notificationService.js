import * as notificationRepo from '../repositories/notificationRepo.js';

/**
 * Create a notification without ever letting a notification failure roll back
 * or corrupt the activity/challenge record that triggered it (FR-NOT-02).
 */
export function notify(userId, message, type = 'info') {
  try {
    return notificationRepo.create({ userId, message, type });
  } catch (error) {
    console.error('[notification] failed to persist notification:', error.message);
    return null;
  }
}

export const list = (userId) => notificationRepo.listByUser(userId);
export const unread = (userId) => notificationRepo.unreadCount(userId);

export function markRead(userId, notificationId) {
  return notificationRepo.markRead(userId, notificationId) > 0;
}

export function markAllRead(userId) {
  return notificationRepo.markAllRead(userId);
}
