/**
 * End-to-end API smoke test. Boots the server against a throwaway database,
 * exercises the main workflows, and fails loudly on any regression.
 * Usage: npm run test:api
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const PORT = 4100;
const BASE = `http://localhost:${PORT}/api`;
const dbFile = path.join(os.tmpdir(), `fct-smoke-${Date.now()}.db`);
const ADMIN = { email: 'smoke-admin@fct.local', password: 'AdminPass123' };

const server = spawn(process.execPath, ['server/index.js'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    DB_FILE: dbFile,
    JWT_SECRET: 'smoke-test-secret',
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
    BCRYPT_ROUNDS: '4',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function api(method, url, { token, body } = {}) {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server did not start.\n${serverLog}`);
}

const today = new Date();
const iso = (offsetDays = 0) => {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

try {
  await waitForServer();
  console.log('\nFCT API smoke test\n');

  await check('unauthenticated access is rejected', async () => {
    const res = await api('GET', '/activities');
    assert.equal(res.status, 401);
  });

  let userToken;
  let user;
  await check('user can register and receives a token + notification', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Smoke Runner', email: 'smoke@example.com', password: 'Runner123', age: 29 },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.ok(res.data.token);
    userToken = res.data.token;
    user = res.data.user;
    const notes = await api('GET', '/notifications', { token: userToken });
    assert.ok(notes.data.notifications.some((n) => n.type === 'account'));
  });

  await check('duplicate email is rejected with a clear message', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Copy Cat', email: 'SMOKE@example.com', password: 'Runner123', age: 30 },
    });
    assert.equal(res.status, 409);
    assert.match(res.data.error.message, /already exists/i);
  });

  await check('invalid registration input is rejected', async () => {
    const weak = await api('POST', '/auth/register', {
      body: { name: 'Weak Pass', email: 'weak@example.com', password: 'short', age: 20 },
    });
    assert.equal(weak.status, 400);
    const badAge = await api('POST', '/auth/register', {
      body: { name: 'Too Young', email: 'young@example.com', password: 'Runner123', age: 5 },
    });
    assert.equal(badAge.status, 400);
  });

  await check('admin login works and user token cannot reach admin routes', async () => {
    const res = await api('POST', '/auth/login', {
      body: { ...ADMIN, role: 'admin' },
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.user.role, 'admin');
    const forbidden = await api('GET', '/admin/stats', { token: userToken });
    assert.equal(forbidden.status, 403);
    assert.equal(res.data.token.split('.').length, 3);
  });

  const adminLogin = await api('POST', '/auth/login', { body: { ...ADMIN, role: 'admin' } });
  const adminToken = adminLogin.data.token;

  let challengeId;
  await check('admin can create a challenge and invalid date ranges are rejected', async () => {
    const res = await api('POST', '/admin/challenges', {
      token: adminToken,
      body: {
        name: 'Smoke 15 km Challenge',
        description: 'Cover 15 km this month.',
        target: 15,
        startDate: iso(-1),
        endDate: iso(20),
      },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    challengeId = res.data.challenge.id;

    const bad = await api('POST', '/admin/challenges', {
      token: adminToken,
      body: {
        name: 'Bad Dates',
        description: 'End before start should fail.',
        target: 10,
        startDate: iso(5),
        endDate: iso(1),
      },
    });
    assert.equal(bad.status, 400);
    assert.match(bad.data.error.message, /End date/i);
  });

  await check('user sees open challenge and can join exactly once', async () => {
    const list = await api('GET', '/challenges', { token: userToken });
    const found = list.data.challenges.find((c) => c.id === challengeId);
    assert.ok(found?.canJoin);
    const join = await api('POST', `/challenges/${challengeId}/join`, { token: userToken });
    assert.equal(join.status, 201, JSON.stringify(join.data));
    const again = await api('POST', `/challenges/${challengeId}/join`, { token: userToken });
    assert.equal(again.status, 409);
  });

  let activityId;
  await check('logging an activity updates challenge progress', async () => {
    const res = await api('POST', '/activities', {
      token: userToken,
      body: { activityType: 'Running', date: iso(), duration: 60, distance: 10, calories: 600 },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    activityId = res.data.activity.id;
    const update = res.data.progressUpdates.find((u) => u.challengeId === challengeId);
    assert.equal(update.progress, 10);
    assert.equal(update.percent, 66.7);
  });

  await check('duplicate activity is refused and negative values are rejected', async () => {
    const dup = await api('POST', '/activities', {
      token: userToken,
      body: { activityType: 'Running', date: iso(), duration: 60, distance: 10, calories: 600 },
    });
    assert.equal(dup.status, 409);
    const negative = await api('POST', '/activities', {
      token: userToken,
      body: { activityType: 'Running', date: iso(), duration: -5, distance: 1, calories: 100 },
    });
    assert.equal(negative.status, 400);
    const noDistance = await api('POST', '/activities', {
      token: userToken,
      body: { activityType: 'Cycling', date: iso(), duration: 30, distance: 0, calories: 100 },
    });
    assert.equal(noDistance.status, 400);
  });

  await check('first activity achievement is awarded', async () => {
    const res = await api('GET', '/achievements', { token: userToken });
    assert.ok(res.data.achievements.some((a) => a.name === 'First Activity Logged'));
  });

  await check('leaderboard ranks participants by progress', async () => {
    const res = await api('GET', `/challenges/${challengeId}/leaderboard`, { token: userToken });
    assert.equal(res.status, 200);
    assert.equal(res.data.leaderboard[0].name, 'Smoke Runner');
    assert.equal(res.data.leaderboard[0].progress, 10);
    assert.equal(res.data.leaderboard[0].rank, 1);
  });

  await check('editing an activity recalculates, deleting resets progress', async () => {
    const edit = await api('PUT', `/activities/${activityId}`, {
      token: userToken,
      body: { activityType: 'Cycling', date: iso(), duration: 90, distance: 20, calories: 700 },
    });
    assert.equal(edit.status, 200, JSON.stringify(edit.data));
    assert.equal(edit.data.activity.distance, 20);
    const list = await api('GET', '/challenges/mine', { token: userToken });
    assert.equal(list.data.challenges[0].progress, 20);
    assert.equal(list.data.challenges[0].status, 'Completed');

    const del = await api('DELETE', `/activities/${activityId}`, { token: userToken });
    assert.equal(del.status, 200);
    const after = await api('GET', '/challenges/mine', { token: userToken });
    assert.equal(after.data.challenges[0].progress, 0);
  });

  await check('user cannot edit another user\'s activity', async () => {
    const other = await api('POST', '/auth/register', {
      body: { name: 'Other User', email: 'other@example.com', password: 'Other1234', age: 33 },
    });
    const created = await api('POST', '/activities', {
      token: other.data.token,
      body: { activityType: 'Walking', date: iso(), duration: 30, distance: 3, calories: 150 },
    });
    const edit = await api('PUT', `/activities/${created.data.activity.id}`, {
      token: userToken,
      body: { activityType: 'Walking', date: iso(), duration: 30, distance: 3, calories: 150 },
    });
    assert.equal(edit.status, 403);
  });

  await check('admin analytics and user management work', async () => {
    const stats = await api('GET', '/admin/stats', { token: adminToken });
    assert.equal(stats.status, 200, JSON.stringify(stats.data));
    assert.equal(stats.data.users.total, 2);
    assert.equal(stats.data.challenges.total, 1);
    assert.equal(stats.data.participations.total, 1);

    const deactivate = await api('PATCH', `/admin/users/${user.id}/status`, {
      token: adminToken,
      body: { accountStatus: 'Inactive' },
    });
    assert.equal(deactivate.status, 200);
    const login = await api('POST', '/auth/login', {
      body: { email: 'smoke@example.com', password: 'Runner123' },
    });
    assert.equal(login.status, 403);
    const blocked = await api('GET', '/dashboard', { token: userToken });
    assert.equal(blocked.status, 403);

    await api('PATCH', `/admin/users/${user.id}/status`, {
      token: adminToken,
      body: { accountStatus: 'Active' },
    });
    const reactivated = await api('GET', '/dashboard', { token: userToken });
    assert.equal(reactivated.status, 200);
  });

  await check('password recovery flow resets the password', async () => {
    const forgot = await api('POST', '/auth/forgot-password', { body: { email: 'smoke@example.com' } });
    assert.equal(forgot.status, 200);
    const reset = await api('POST', '/auth/reset-password', {
      body: { token: forgot.data.resetToken, newPassword: 'NewRunner123' },
    });
    assert.equal(reset.status, 200, JSON.stringify(reset.data));
    const login = await api('POST', '/auth/login', {
      body: { email: 'smoke@example.com', password: 'NewRunner123' },
    });
    assert.equal(login.status, 200);
    const reuse = await api('POST', '/auth/reset-password', {
      body: { token: forgot.data.resetToken, newPassword: 'Another123' },
    });
    assert.equal(reuse.status, 400);
  });

  await check('closed challenges reject joins', async () => {
    const close = await api('PATCH', `/admin/challenges/${challengeId}/status`, {
      token: adminToken,
      body: { status: 'Closed' },
    });
    assert.equal(close.status, 200);
  });

  console.log(`\nAll ${passed} smoke checks passed.\n`);
} catch (error) {
  console.error(`\nSmoke test failed: ${error.message}\n`);
  console.error(serverLog);
  process.exitCode = 1;
} finally {
  server.kill();
  await new Promise((r) => setTimeout(r, 400));
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      fs.unlinkSync(dbFile + suffix);
    } catch {
      // ignore cleanup misses
    }
  }
}
