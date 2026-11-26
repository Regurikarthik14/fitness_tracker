import { badRequest } from './errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function fail(message, details) {
  throw badRequest(message, details);
}

export function requiredString(value, field, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string') fail(`${field} is required.`);
  const trimmed = value.trim();
  if (trimmed.length < min) {
    fail(min === 1 ? `${field} is required.` : `${field} must be at least ${min} characters.`);
  }
  if (trimmed.length > max) fail(`${field} must be at most ${max} characters.`);
  return trimmed;
}

export function email(value) {
  const trimmed = requiredString(value, 'Email', { max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(trimmed)) fail('Enter a valid email address.');
  return trimmed;
}

export function password(value, field = 'Password') {
  if (typeof value !== 'string' || value.length < 8) {
    fail(`${field} must be at least 8 characters long.`);
  }
  if (value.length > 72) fail(`${field} must be at most 72 characters long.`);
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    fail(`${field} must contain at least one letter and one number.`);
  }
  return value;
}

export function age(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 13 || num > 120) {
    fail('Age must be a whole number between 13 and 120.');
  }
  return num;
}

export function isoDate(value, field = 'Date') {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    fail(`${field} must be a valid date in YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(`${field} is not a valid calendar date.`);
  }
  return value;
}

export function positiveInt(value, field, { min = 1, max = 100000 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < min) {
    fail(`${field} must be a whole number of at least ${min}.`);
  }
  if (num > max) fail(`${field} is too large.`);
  return num;
}

export function nonNegativeNumber(value, field) {
  if (value === '' || value === null || value === undefined) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    fail(`${field} must be a number greater than or equal to 0.`);
  }
  if (num > 1000000) fail(`${field} is too large.`);
  return Math.round(num * 100) / 100;
}

export function positiveNumber(value, field) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) fail(`${field} must be a number greater than 0.`);
  if (num > 1000000) fail(`${field} is too large.`);
  return Math.round(num * 100) / 100;
}

export function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) fail(`${field} must be one of: ${allowed.join(', ')}.`);
  return value;
}

export function dateRange(startDate, endDate) {
  const start = isoDate(startDate, 'Start date');
  const end = isoDate(endDate, 'End date');
  if (end < start) fail('End date cannot be earlier than start date.');
  return { startDate: start, endDate: end };
}

export function todayISO(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function isWithin(date, startDate, endDate) {
  return date >= startDate && date <= endDate;
}
