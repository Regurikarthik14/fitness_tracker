import { app } from './app.js';
import { config } from './config.js';

const server = app.listen(config.port, () => {
  console.log(`FCT API listening on http://localhost:${config.port} (${config.env})`);
  if (config.jwtSecret.startsWith('fct-development-secret')) {
    console.warn('[security] Using the default development JWT secret. Set JWT_SECRET before deploying.');
  }
});

const shutdown = (signal) => {
  console.log(`\n${signal} received, closing server...`);
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
