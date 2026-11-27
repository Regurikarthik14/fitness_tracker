/**
 * Demo data used by both `npm run seed` and the automatic demo session.
 *
 * The client has no sign-in screen, so a fresh database (including the /tmp
 * database on serverless hosts) must be able to serve a populated demo account
 * on first visit. Everything here is idempotent.
 */
import { db } from '../db/index.js';
import { hashPassword } from '../utils/security.js';
import * as userRepo from '../repositories/userRepo.js';
import * as challengeRepo from '../repositories/challengeRepo.js';
import { join } from './challengeService.js';
import * as activityService from './activityService.js';
import { evaluate } from './achievementService.js';

export const DEMO_PASSWORD = 'Demo@1234';

export const DEMO_PARTICIPANT = { name: 'Ava Chen', email: 'ava@fct.local', age: 28 };

const demoUsers = [
  DEMO_PARTICIPANT,
  { name: 'Marcus Reid', email: 'marcus@fct.local', age: 34 },
  { name: 'Priya Nair', email: 'priya@fct.local', age: 31 },
];

const iso = (offsetDays) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const challengeSeeds = () => [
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

const activitySeeds = () => ({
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
});

/** Create the demo participants if they are missing. */
export async function ensureDemoParticipants() {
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
    }
    users[demo.email] = user;
  }
  return users;
}

/** The account the client signs in as automatically. */
export async function ensureDemoParticipant() {
  const users = await ensureDemoParticipants();
  return users[DEMO_PARTICIPANT.email];
}

/** Seed challenges, activities and participations. Safe to call repeatedly. */
export async function ensureDemoData() {
  const users = await ensureDemoParticipants();

  const admin = db.prepare('SELECT * FROM administrators ORDER BY admin_id LIMIT 1').get();
  if (!admin) return users;

  const challenges = [];
  for (const seed of challengeSeeds()) {
    let challenge = challengeRepo.list().find((item) => item.name === seed.name);
    if (!challenge) {
      challenge = challengeRepo.createChallenge({ adminId: admin.admin_id, ...seed });
    }
    challenges.push(challengeRepo.findById(challenge.id));
  }

  for (const [email, activities] of Object.entries(activitySeeds())) {
    const user = users[email];
    for (const activity of activities) {
      try {
        activityService.create(user.user_id, activity);
      } catch (error) {
        if (!error.message.includes('already logged')) throw error;
      }
    }
    evaluate(user.user_id);
  }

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
      if (!error.message.includes('already joined')) throw error;
    }
  }

  return users;
}
