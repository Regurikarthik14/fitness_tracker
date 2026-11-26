import { db } from '../db/index.js';

export function findAdminById(adminId) {
  return db.prepare('SELECT * FROM administrators WHERE admin_id = ?').get(adminId);
}

export function findAdminByEmail(email) {
  return db.prepare('SELECT * FROM administrators WHERE email = ?').get(email);
}

export const toPublicAdmin = (row) =>
  row && { id: row.admin_id, name: row.name, email: row.email, role: 'admin' };

export function createReset({ userId, tokenHash, expiresAt }) {
  db.prepare('DELETE FROM password_resets WHERE user_id = ? AND used = 0').run(userId);
  db.prepare(
    'INSERT INTO password_resets (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(userId, tokenHash, expiresAt, new Date().toISOString());
}

export function findValidReset(tokenHash) {
  return db
    .prepare(
      `SELECT r.*, u.email FROM password_resets r JOIN users u ON u.user_id = r.user_id
       WHERE r.token_hash = ? AND r.used = 0 AND r.expires_at > ?`
    )
    .get(tokenHash, new Date().toISOString());
}

export function consumeReset(resetId) {
  db.prepare('UPDATE password_resets SET used = 1 WHERE reset_id = ?').run(resetId);
}
