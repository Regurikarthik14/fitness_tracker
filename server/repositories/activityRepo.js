import { db } from '../db/index.js';

const SELECT_BASE = `SELECT a.activity_id AS id, a.user_id AS userId, a.activity_type AS activityType,
  a.date, a.duration, a.distance, a.calories, a.created_at AS createdAt,
  u.name AS userName
  FROM fitness_activities a JOIN users u ON u.user_id = a.user_id`;

export function createActivity({ userId, activityType, date, duration, distance, calories }) {
  const result = db
    .prepare(
      `INSERT INTO fitness_activities (user_id, activity_type, date, duration, distance, calories, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(userId, activityType, date, duration, distance, calories, new Date().toISOString());
  return findById(Number(result.lastInsertRowid));
}

export function findById(activityId) {
  return db.prepare(`${SELECT_BASE} WHERE a.activity_id = ?`).get(activityId);
}

export function updateActivity(activityId, { activityType, date, duration, distance, calories }) {
  db.prepare(
    `UPDATE fitness_activities
     SET activity_type = ?, date = ?, duration = ?, distance = ?, calories = ?
     WHERE activity_id = ?`
  ).run(activityType, date, duration, distance, calories, activityId);
  return findById(activityId);
}

export function deleteActivity(activityId) {
  return db.prepare('DELETE FROM fitness_activities WHERE activity_id = ?').run(activityId).changes;
}

export function duplicateExists({ userId, activityType, date, duration, distance, calories }, excludeId = 0) {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM fitness_activities
         WHERE user_id = ? AND activity_type = ? AND date = ?
           AND duration = ? AND distance = ? AND calories = ? AND activity_id <> ?`
      )
      .get(userId, activityType, date, duration, distance, calories, excludeId)
  );
}

export function listByUser(userId, { type, from, to, limit = 100 } = {}) {
  const clauses = ['a.user_id = ?'];
  const params = [userId];
  if (type) {
    clauses.push('a.activity_type = ?');
    params.push(type);
  }
  if (from) {
    clauses.push('a.date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('a.date <= ?');
    params.push(to);
  }
  params.push(limit);
  return db
    .prepare(`${SELECT_BASE} WHERE ${clauses.join(' AND ')} ORDER BY a.date DESC, a.activity_id DESC LIMIT ?`)
    .all(...params);
}

export function listAll({ userId, type, from, to, limit = 200 } = {}) {
  const clauses = ['1 = 1'];
  const params = [];
  if (userId) {
    clauses.push('a.user_id = ?');
    params.push(userId);
  }
  if (type) {
    clauses.push('a.activity_type = ?');
    params.push(type);
  }
  if (from) {
    clauses.push('a.date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('a.date <= ?');
    params.push(to);
  }
  params.push(limit);
  return db
    .prepare(`${SELECT_BASE} WHERE ${clauses.join(' AND ')} ORDER BY a.date DESC, a.activity_id DESC LIMIT ?`)
    .all(...params);
}

export function progressInWindow(userId, startDate, endDate) {
  return db
    .prepare(
      `SELECT COALESCE(ROUND(SUM(distance), 2), 0) AS distance,
              COUNT(*) AS sessions,
              COALESCE(ROUND(SUM(calories), 0), 0) AS calories
       FROM fitness_activities
       WHERE user_id = ? AND date BETWEEN ? AND ?`
    )
    .get(userId, startDate, endDate);
}

export function totalsForUser(userId) {
  return db
    .prepare(
      `SELECT COUNT(*) AS activities,
              COALESCE(ROUND(SUM(distance), 2), 0) AS distance,
              COALESCE(ROUND(SUM(calories), 0), 0) AS calories,
              COALESCE(SUM(duration), 0) AS minutes
       FROM fitness_activities WHERE user_id = ?`
    )
    .get(userId);
}

export function totals() {
  return db
    .prepare(
      `SELECT COUNT(*) AS activities,
              COALESCE(ROUND(SUM(distance), 2), 0) AS distance
       FROM fitness_activities`
    )
    .get();
}
