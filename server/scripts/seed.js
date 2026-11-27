/**
 * Seed demo data: participants, challenges, participations and activities.
 * Safe to re-run: existing demo users, challenges and identical activities are skipped.
 * Usage: npm run seed
 */
import { db } from '../db/index.js';
import { config } from '../config.js';
import { DEMO_PASSWORD, ensureDemoData } from '../services/demoSeedService.js';

try {
  await ensureDemoData();
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exit(1);
}

const counts = {
  users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
  challenges: db.prepare('SELECT COUNT(*) AS n FROM challenges').get().n,
  participations: db.prepare('SELECT COUNT(*) AS n FROM participations').get().n,
  activities: db.prepare('SELECT COUNT(*) AS n FROM fitness_activities').get().n,
};

console.log('Seed complete:', counts);
console.log('\nSign in with:');
console.log(`  Participant : ava@fct.local / ${DEMO_PASSWORD}`);
console.log(`  Administrator: ${config.seedAdminEmail} / ${config.seedAdminPassword}`);
if (config.seedAdminPassword === 'Admin@12345') {
  console.log('  (default admin password — set ADMIN_PASSWORD before deploying)');
}
