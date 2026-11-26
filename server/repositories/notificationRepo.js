import { db } from '../db/index.js';

export function create({ userId, message, type = 'info' }) {
  const result = db
    .prepare('INSERT INTO notifications (user_id, message, type, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, message, type, new Date().toISOString());
  return db.prepare('SELECT * FROM notifications WHERE notification_id = ?').get(Number(result.lastInsertRowid));
}

export function listByUser(userId, limit = 50) {
  return db
    .prepare(
      `SELECT notification_id AS id, message, type, is_read AS isRead, created_at AS createdAt
       FROM notifications WHERE user_id = ? ORDER BY created_at DESC, notification_id DESC LIMIT ?`
    )
    .all(userId, limit)
    .map((n) => ({ ...n, isRead: Boolean(n.isRead) }));
}

export function markRead(userId, notificationId) {
  return db
    .prepare('UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?')
    .run(notificationId, userId).changes;
}

export function markAllRead(userId) {
  return db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId).changes;
}

export function unreadCount(userId) {
  return db
    .prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(userId).count;
}
