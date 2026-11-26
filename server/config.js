import 'dotenv/config';
import os from 'node:os';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');

// Serverless hosts (Vercel) only allow writes to the OS temp directory, so the
// database file defaults to /tmp there instead of the read-only project folder.
const isServerless = Boolean(process.env.VERCEL);
const defaultDbFile = isServerless
  ? path.join(os.tmpdir(), 'fct.db')
  : path.join(rootDir, 'server', 'data', 'fct.db');

export const config = {
  env: process.env.NODE_ENV || (isServerless ? 'production' : 'development'),
  port: Number(process.env.PORT || 4000),
  dbFile: process.env.DB_FILE || defaultDbFile,
  isServerless,
  jwtSecret: process.env.JWT_SECRET || 'fct-development-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  resetTokenTtlMinutes: Number(process.env.RESET_TOKEN_TTL_MINUTES || 30),
  seedAdminEmail: process.env.ADMIN_EMAIL || 'admin@fct.local',
  seedAdminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  seedAdminName: process.env.ADMIN_NAME || 'FCT Administrator',
  // In development the password-reset token is returned by the API so the
  // flow can be exercised without an email provider.
  exposeResetToken: process.env.EXPOSE_RESET_TOKEN
    ? process.env.EXPOSE_RESET_TOKEN === 'true'
    : process.env.NODE_ENV !== 'production',
};

export const isProduction = () => config.env === 'production';
