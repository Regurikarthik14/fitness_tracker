import { config } from '../config.js';
import * as userRepo from '../repositories/userRepo.js';
import * as adminRepo from '../repositories/adminRepo.js';
import * as activityRepo from '../repositories/activityRepo.js';
import * as participationRepo from '../repositories/participationRepo.js';
import * as achievementRepo from '../repositories/achievementRepo.js';
import { hashPassword, verifyPassword, signToken, sha256, randomToken } from '../utils/security.js';
import * as v from '../utils/validation.js';
import { conflict, forbidden, notFound, unauthorized, badRequest } from '../utils/errors.js';
import { notify } from './notificationService.js';
import { DEMO_PARTICIPANT, ensureDemoData } from './demoSeedService.js';

export async function register(payload = {}) {
  const name = v.requiredString(payload.name, 'Name', { min: 2, max: 80 });
  const email = v.email(payload.email);
  v.password(payload.password);
  const age = v.age(payload.age);

  if (userRepo.findByEmail(email)) {
    throw conflict('An account with this email already exists.');
  }

  const passwordHash = await hashPassword(payload.password);
  const user = userRepo.createUser({
    name,
    email,
    passwordHash,
    age,
    registrationDate: new Date().toISOString(),
  });

  notify(user.user_id, `Welcome to Fitness Challenge Tracker, ${user.name}! Start by logging an activity or joining a challenge.`, 'account');

  return {
    token: signToken({ id: user.user_id, role: 'user', email: user.email, name: user.name }),
    user: userRepo.toPublicUser(user),
  };
}

export async function login(payload = {}) {
  const email = v.email(payload.email);
  if (typeof payload.password !== 'string' || !payload.password) {
    throw badRequest('Password is required.');
  }
  const role = payload.role === 'admin' ? 'admin' : 'user';

  if (role === 'admin') {
    const admin = adminRepo.findAdminByEmail(email);
    if (!admin || !(await verifyPassword(payload.password, admin.password_hash))) {
      throw unauthorized('Invalid email or password.');
    }
    return {
      token: signToken({ id: admin.admin_id, role: 'admin', email: admin.email, name: admin.name }),
      user: adminRepo.toPublicAdmin(admin),
    };
  }

  const user = userRepo.findByEmail(email);
  if (!user || !(await verifyPassword(payload.password, user.password_hash))) {
    throw unauthorized('Invalid email or password.');
  }
  if (user.account_status !== 'Active') {
    throw forbidden('Your account has been deactivated. Please contact an administrator.');
  }
  return {
    token: signToken({ id: user.user_id, role: 'user', email: user.email, name: user.name }),
    user: userRepo.toPublicUser(user),
  };
}

/**
 * The client has no sign-in screen, so it opens with the demo participant.
 * A fresh database is seeded on first use, which keeps deployments usable
 * without running the seed script by hand.
 */
export async function demoSession() {
  let user = userRepo.findByEmail(DEMO_PARTICIPANT.email);
  if (!user) {
    const users = await ensureDemoData();
    user = users[DEMO_PARTICIPANT.email];
  }
  if (user.account_status !== 'Active') {
    throw forbidden('The demo account has been deactivated.');
  }
  return {
    token: signToken({ id: user.user_id, role: 'user', email: user.email, name: user.name }),
    user: userRepo.toPublicUser(user),
  };
}

export function profile(userId) {
  const user = userRepo.findById(userId);
  if (!user) throw notFound('User account not found.');
  const totals = activityRepo.totalsForUser(userId);
  const participation = participationRepo.countAll();
  return {
    ...userRepo.toPublicUser(user),
    stats: {
      ...totals,
      achievements: achievementRepo.countByUser(userId),
      challengesJoined: participationRepo.listByUser(userId).length,
      challengesCompleted: participationRepo.completedCountForUser(userId),
    },
    platformTotals: participation,
  };
}

export function updateProfile(userId, payload = {}) {
  const name = v.requiredString(payload.name, 'Name', { min: 2, max: 80 });
  const age = v.age(payload.age);
  return userRepo.toPublicUser(userRepo.updateProfile(userId, { name, age }));
}

export async function changePassword(userId, payload = {}) {
  const user = userRepo.findById(userId);
  if (!user) throw notFound('User account not found.');
  if (typeof payload.currentPassword !== 'string' || !payload.currentPassword) {
    throw badRequest('Current password is required.');
  }
  if (!(await verifyPassword(payload.currentPassword, user.password_hash))) {
    throw badRequest('Current password is incorrect.');
  }
  v.password(payload.newPassword, 'New password');
  const passwordHash = await hashPassword(payload.newPassword);
  userRepo.updatePassword(userId, passwordHash);
  notify(userId, 'Your password was changed successfully.', 'account');
  return { message: 'Password updated successfully.' };
}

export function forgotPassword(payload = {}) {
  const email = v.email(payload.email);
  const user = userRepo.findByEmail(email);
  const response = {
    message: 'If an account exists for that email, a password reset link has been generated.',
  };
  if (!user) return response;

  const token = randomToken();
  const expiresAt = new Date(Date.now() + config.resetTokenTtlMinutes * 60_000).toISOString();
  adminRepo.createReset({ userId: user.user_id, tokenHash: sha256(token), expiresAt });
  if (config.exposeResetToken) response.resetToken = token;
  return response;
}

export async function resetPassword(payload = {}) {
  if (typeof payload.token !== 'string' || payload.token.length < 20) {
    throw badRequest('A valid reset token is required.');
  }
  v.password(payload.newPassword, 'New password');
  const reset = adminRepo.findValidReset(sha256(payload.token));
  if (!reset) throw badRequest('This reset link is invalid or has expired. Please request a new one.');

  userRepo.updatePassword(reset.user_id, await hashPassword(payload.newPassword));
  adminRepo.consumeReset(reset.reset_id);
  notify(reset.user_id, 'Your password was reset successfully.', 'account');
  return { message: 'Password reset successfully. You can now sign in.' };
}
