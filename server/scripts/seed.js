/**
 * Seed demo data: participants, challenges, participations and activities.
 * Safe to re-run: existing demo users, challenges and identical activities are skipped.
 * Usage: npm run seed
 */
import { db } from '../db/index.js';
import { hashPassword } from '../utils/security.js';
import * as userRepo from '../repositories/userRepo.js';
import * as challengeRepo from '../repositories/challengeRepo.js';
import * as adminRepo from '../repositories/adminRepo.js';
import { config } from '../config.js';
import { join } from '../services/challengeService.js';
import * as activityService from '../services/activityService.js';
import { evaluate } from '../services/achievementService.js';

const iso = (offsetDays) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const DEMO_PASSWORD = 'Demo@1234';

const demoUsers = [
  { name: 'Ava Chen', email: 'ava@fct.local', age: 28 },
  { name: 'Marcus Reid', email: 'marcus@fct.local', age: 34 },
  { name: 'Priya Nair', email: 'priya@fct.local', age: 31 },
];

const admin = db.prepare('SELECT * FROM administrators ORDER BY admin_id LIMIT 1').get();
if (!admin) {
  console.error('No administrator found. Start the server once to seed the admin account.');
  process.exit(1);
}

const passwordHash = await hashPassword(DEMO_PASSWORD);
const users = {};
for (const demo of demoUsers) {
  let user = userRepo.findByEmail(demo.email);
  if (!user) {
    user = userRepo.createUser({
      name: demo.name,
      email: demo.email,
      passwordHash,
      age: demo.age,
      registrationDate: new Date().toISOString(),
    });
    console.log(`Created participant ${demo.name} <${demo.email}>`);
  }
  users[demo.email] = user;
}

const challengeSeeds = [
  {
    name: 'Autumn 100 km',
    description: 'Cover 100 kilometres before the season ends. Every walk, run and ride counts.',
    target: 100,
    startDate: iso(-12),
    endDate: iso(18),
  },
  {
    name: '30 km in 30 Days',
    description: 'A steady 30 kilometre goal for the month. Consistency beats intensity.',
    target: 30,
    startDate: iso(-5),
    endDate: iso(25),
  },
  {
    name: 'Weekend Rider Sprint',
    description: 'A short, sharp cycling-friendly challenge: 15 km within the window.',
    target: 15,
    startDate: iso(-2),
    endDate: iso(12),
  },
];

const challenges = [];
for (const seed of challengeSeeds) {
  let challenge = challengeRepo.list().find((item) => item.name === seed.name);
  if (!challenge) {
    challenge = challengeRepo.createChallenge({ adminId: admin.admin_id, ...seed });
    console.log(`Created challenge "${seed.name}"`);
  }
  challenges.push(challengeRepo.findById(challenge.id));
}

const activitySeeds = {
  'ava@fct.local': [
    { activityType: 'Running', date: iso(-9), duration: 42, distance: 7.4, calories: 520 },
    { activityType: 'Cycling', date: iso(-6), duration: 75, distance: 24.8, calories: 610 },
    { activityType: 'Running', date: iso(-3), duration: 58, distance: 10.2, calories: 720 },
    { activityType: 'Walking', date: iso(-1), duration: 45, distance: 4.1, calories: 190 },
  ],
  'marcus@fct.local': [
    { activityType: 'Cycling', date: iso(-7), duration: 95, distance: 32.5, calories: 780 },
    { activityType: 'Running', date: iso(-4), duration: 35, distance: 6.1, calories: 430 },
    { activityType: 'Workout', date: iso(-2), duration: 50, distance: 0, calories: 380 },
  ],
  'priya@fct.local': [
    { activityType: 'Walking', date: iso(-5), duration: 60, distance: 5.6, calories: 240 },
    { activityType: 'Running', date: iso(-2), duration: 30, distance: 5.0, calories: 360 },
  ],
};

for (const [email, activities] of Object.entries(activitySeeds)) {
  const user = users[email];
  for (const activity of activities) {
    try {
      activityService.create(user.user_id, activity);
    } catch (error) {
      if (!error.message.includes('already logged')) {
        console.warn(`Skipped ${email} ${activity.activityType} ${activity.date}: ${error.message}`);
      }
    }
  }
  evaluate(user.user_id);
}

// Join challenges after logging so pre-existing activities inside the window count immediately.
const joins = [
  ['ava@fct.local', challenges[0].id],
  ['ava@fct.local', challenges[1].id],
  ['marcus@fct.local', challenges[0].id],
  ['priya@fct.local', challenges[2].id],
];

for (const [email, challengeId] of joins) {
  try {
    join(users[email].user_id, challengeId);
  } catch (error) {
    if (!error.message.includes('already joined')) {
      console.warn(`Could not join ${email} to challenge ${challengeId}: ${error.message}`);
    }
  }
}

const counts = {
  users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
  challenges: db.prepare('SELECT COUNT(*) AS n FROM challenges').get().n,
  participations: db.prepare('SELECT COUNT(*) AS n FROM participations').get().n,
  activities: db.prepare('SELECT COUNT(*) AS n FROM fitness_activities').get().n,
};

console.log('\nSeed complete:', counts);
console.log('\nSign in with:');
console.log(`  Participant : ava@fct.local / ${DEMO_PASSWORD}`);
console.log(`  Administrator: ${config.seedAdminEmail} / ${config.seedAdminPassword}`);
if (config.seedAdminPassword === 'Admin@12345') {
  console.log('  (default admin password — set ADMIN_PASSWORD before deploying)');
}
