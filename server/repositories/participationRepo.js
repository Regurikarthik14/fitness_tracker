import { db } from '../db/index.js';

export function createParticipation({ userId, challengeId, joiningDate, progress = 0, status = 'Active' }) {
  const result = db
    .prepare(
      `INSERT INTO participations (user_id, challenge_id, progress, joining_date, status)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(userId, challengeId, progress, joiningDate, status);
  return findById(Number(result.lastInsertRowid));
}

export function findById(participationId) {
  return db
    .prepare('SELECT * FROM participations WHERE participation_id = ?')
    .get(participationId);
}

export function find(userId, challengeId) {
  return db
    .prepare('SELECT * FROM participations WHERE user_id = ? AND challenge_id = ?')
    .get(userId, challengeId);
}

export function listByUser(userId) {
  return db
    .prepare(
      `SELECT p.participation_id AS id, p.user_id AS userId, p.challenge_id AS challengeId,
              p.progress, p.joining_date AS joiningDate, p.status,
              c.name, c.description, c.target, c.start_date AS startDate, c.end_date AS endDate,
              c.status AS challengeStatus
       FROM participations p JOIN challenges c ON c.challenge_id = p.challenge_id
       WHERE p.user_id = ?
       ORDER BY p.status = 'Active' DESC, c.end_date DESC`
    )
    .all(userId);
}

export function allForUser(userId) {
  return db
    .prepare(
      `SELECT p.participation_id AS id, p.user_id AS userId, p.challenge_id AS challengeId,
              p.progress, p.status,
              c.name, c.target, c.start_date AS startDate, c.end_date AS endDate
       FROM participations p JOIN challenges c ON c.challenge_id = p.challenge_id
       WHERE p.user_id = ?`
    )
    .all(userId);
}

export function updateProgress(participationId, progress, status) {
  db.prepare('UPDATE participations SET progress = ?, status = ? WHERE participation_id = ?').run(
    progress,
    status,
    participationId
  );
  return findById(participationId);
}

export function leaderboard(challengeId) {
  return db
    .prepare(
      `SELECT p.participation_id AS id, p.progress, p.status, p.joining_date AS joiningDate,
              p.user_id AS userId, u.name
       FROM participations p JOIN users u ON u.user_id = p.user_id
       WHERE p.challenge_id = ?
       ORDER BY p.progress DESC, p.joining_date ASC, u.name ASC`
    )
    .all(challengeId);
}

export function listByChallenge(challengeId) {
  return db
    .prepare(
      `SELECT p.participation_id AS id, p.progress, p.status, p.joining_date AS joiningDate,
              u.user_id AS userId, u.name, u.email
       FROM participations p JOIN users u ON u.user_id = p.user_id
       WHERE p.challenge_id = ?
       ORDER BY p.progress DESC, p.joining_date ASC`
    )
    .all(challengeId);
}

export function countAll() {
  return db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active,
              SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed
       FROM participations`
    )
    .get();
}

export function completedCountForUser(userId) {
  return db
    .prepare("SELECT COUNT(*) AS count FROM participations WHERE user_id = ? AND status = 'Completed'")
    .get(userId).count;
}
