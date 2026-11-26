import { db } from '../db/index.js';

export function createUser({ name, email, passwordHash, age, registrationDate, accountStatus = 'Active' }) {
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, age, registration_date, account_status)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(name, email, passwordHash, age, registrationDate, accountStatus);
  return findById(Number(result.lastInsertRowid));
}

export function findById(userId) {
  return db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
}

export function findByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function updateProfile(userId, { name, age }) {
  db.prepare('UPDATE users SET name = ?, age = ? WHERE user_id = ?').run(name, age, userId);
  return findById(userId);
}

export function updatePassword(userId, passwordHash) {
  db.prepare('UPDATE users SET password_hash = ? WHERE user_id = ?').run(passwordHash, userId);
}

export function updateStatus(userId, accountStatus) {
  db.prepare('UPDATE users SET account_status = ? WHERE user_id = ?').run(accountStatus, userId);
  return findById(userId);
}

export function listUsers() {
  return db
    .prepare(
      `SELECT u.user_id AS id, u.name, u.email, u.age, u.registration_date AS registrationDate,
              u.account_status AS accountStatus,
              (SELECT COUNT(*) FROM fitness_activities a WHERE a.user_id = u.user_id) AS activityCount,
              (SELECT COALESCE(ROUND(SUM(a.distance), 1), 0) FROM fitness_activities a WHERE a.user_id = u.user_id) AS totalDistance,
              (SELECT COUNT(*) FROM participations p WHERE p.user_id = u.user_id) AS challengeCount
       FROM users u
       ORDER BY u.user_id DESC`
    )
    .all();
}

export function countUsers() {
  return db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN account_status = 'Active' THEN 1 ELSE 0 END) AS active
       FROM users`
    )
    .get();
}

export const toPublicUser = (row) =>
  row && {
    id: row.user_id,
    name: row.name,
    email: row.email,
    age: row.age,
    registrationDate: row.registration_date,
    accountStatus: row.account_status,
  };
