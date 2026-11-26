import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

export const db = new DatabaseSync(config.dbFile);

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(path.join(import.meta.dirname, 'schema.sql'), 'utf8'));

const DEFAULT_ACTIVITY_TYPES = [
  { name: 'Walking', description: 'Leisure or brisk walking', distanceBased: 1 },
  { name: 'Running', description: 'Outdoor or treadmill running', distanceBased: 1 },
  { name: 'Cycling', description: 'Road or indoor cycling', distanceBased: 1 },
  { name: 'Workout', description: 'Strength, HIIT or gym session', distanceBased: 0 },
];

const insertType = db.prepare(
  `INSERT OR IGNORE INTO activity_types (name, description, distance_based) VALUES (?, ?, ?)`
);
for (const type of DEFAULT_ACTIVITY_TYPES) {
  insertType.run(type.name, type.description, type.distanceBased);
}

// Seed the first administrator so the admin panel is reachable on a fresh install.
const adminCount = db.prepare('SELECT COUNT(*) AS count FROM administrators').get().count;
if (adminCount === 0) {
  db.prepare(
    'INSERT INTO administrators (name, email, password_hash) VALUES (?, ?, ?)'
  ).run(
    config.seedAdminName,
    config.seedAdminEmail.toLowerCase(),
    bcrypt.hashSync(config.seedAdminPassword, config.bcryptRounds)
  );
}

/** Run a function inside a SQLite transaction, rolling back on any error. */
export function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // connection already rolled back
    }
    throw error;
  }
}

export function activityTypes() {
  return db
    .prepare('SELECT name, description, distance_based FROM activity_types WHERE is_active = 1 ORDER BY name')
    .all();
}
