-- Fitness Challenge Tracker relational schema (SQLite dialect)

PRAGMA foreign_keys = ON;

-- Extensible activity catalogue: add a row to support a new activity type.
CREATE TABLE IF NOT EXISTS activity_types (
  name            TEXT PRIMARY KEY,
  description     TEXT NOT NULL DEFAULT '',
  distance_based  INTEGER NOT NULL DEFAULT 1 CHECK (distance_based IN (0, 1)),
  is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS users (
  user_id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name               TEXT NOT NULL,
  email              TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash      TEXT NOT NULL,
  age                INTEGER NOT NULL CHECK (age BETWEEN 13 AND 120),
  registration_date  TEXT NOT NULL,
  account_status     TEXT NOT NULL DEFAULT 'Active'
                     CHECK (account_status IN ('Active', 'Inactive'))
);

CREATE TABLE IF NOT EXISTS administrators (
  admin_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fitness_activities (
  activity_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  activity_type  TEXT NOT NULL REFERENCES activity_types(name),
  date           TEXT NOT NULL,
  duration       INTEGER NOT NULL CHECK (duration > 0),
  distance       REAL NOT NULL DEFAULT 0 CHECK (distance >= 0),
  calories       REAL NOT NULL DEFAULT 0 CHECK (calories >= 0),
  created_at     TEXT NOT NULL,
  -- A byte-identical activity on the same day is a duplicate and must not be
  -- counted twice toward challenge progress.
  UNIQUE (user_id, activity_type, date, duration, distance, calories)
);

CREATE TABLE IF NOT EXISTS challenges (
  challenge_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id      INTEGER NOT NULL REFERENCES administrators(admin_id),
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  target        REAL NOT NULL CHECK (target > 0),
  start_date    TEXT NOT NULL,
  end_date      TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
  created_at    TEXT NOT NULL,
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS participations (
  participation_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  challenge_id      INTEGER NOT NULL REFERENCES challenges(challenge_id) ON DELETE CASCADE,
  progress          REAL NOT NULL DEFAULT 0 CHECK (progress >= 0),
  joining_date      TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active', 'Completed')),
  UNIQUE (user_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  achievement_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  date_earned     TEXT NOT NULL,
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  message          TEXT NOT NULL,
  type             TEXT NOT NULL DEFAULT 'info',
  is_read          INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_resets (
  reset_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  used        INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1)),
  created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activities_user_date
  ON fitness_activities(user_id, date);
CREATE INDEX IF NOT EXISTS idx_participations_challenge
  ON participations(challenge_id, progress DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_password_resets_token
  ON password_resets(token_hash);
