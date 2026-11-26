import { db } from '../db/index.js';

export function listByUser(userId) {
  return db
    .prepare(
      `SELECT achievement_id AS id, name, description, date_earned AS dateEarned
       FROM achievements WHERE user_id = ? ORDER BY date_earned DESC, achievement_id DESC`
    )
    .all(userId);
}

export function findByName(userId, name) {
  return db
    .prepare('SELECT * FROM achievements WHERE user_id = ? AND name = ?')
    .get(userId, name);
}

export function create({ userId, name, description, dateEarned }) {
  const result = db
    .prepare(
      'INSERT INTO achievements (user_id, name, description, date_earned) VALUES (?, ?, ?, ?)'
    )
    .run(userId, name, description, dateEarned);
  return db.prepare('SELECT * FROM achievements WHERE achievement_id = ?').get(Number(result.lastInsertRowid));
}

export function countByUser(userId) {
  return db.prepare('SELECT COUNT(*) AS count FROM achievements WHERE user_id = ?').get(userId).count;
}
