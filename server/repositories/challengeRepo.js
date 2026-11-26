import { db } from '../db/index.js';

const SELECT_BASE = `SELECT c.challenge_id AS id, c.admin_id AS adminId, c.name, c.description,
  c.target, c.start_date AS startDate, c.end_date AS endDate, c.status, c.created_at AS createdAt,
  (SELECT COUNT(*) FROM participations p WHERE p.challenge_id = c.challenge_id) AS participants
  FROM challenges c`;

export function createChallenge({ adminId, name, description, target, startDate, endDate, status = 'Open' }) {
  const result = db
    .prepare(
      `INSERT INTO challenges (admin_id, name, description, target, start_date, end_date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(adminId, name, description, target, startDate, endDate, status, new Date().toISOString());
  return findById(Number(result.lastInsertRowid));
}

export function findById(challengeId) {
  return db.prepare(`${SELECT_BASE} WHERE c.challenge_id = ?`).get(challengeId);
}

export function updateChallenge(challengeId, { name, description, target, startDate, endDate, status }) {
  db.prepare(
    `UPDATE challenges
     SET name = ?, description = ?, target = ?, start_date = ?, end_date = ?, status = ?
     WHERE challenge_id = ?`
  ).run(name, description, target, startDate, endDate, status, challengeId);
  return findById(challengeId);
}

export function setStatus(challengeId, status) {
  db.prepare('UPDATE challenges SET status = ? WHERE challenge_id = ?').run(status, challengeId);
  return findById(challengeId);
}

export function list() {
  return db
    .prepare(`${SELECT_BASE} ORDER BY CASE WHEN c.status = 'Open' THEN 0 ELSE 1 END, c.start_date DESC, c.challenge_id DESC`)
    .all();
}

export function count() {
  return db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open,
              SUM(CASE WHEN status = 'Open' AND date('now') BETWEEN start_date AND end_date THEN 1 ELSE 0 END) AS running
       FROM challenges`
    )
    .get();
}
