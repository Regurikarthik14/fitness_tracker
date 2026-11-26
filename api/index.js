/**
 * Vercel serverless entry point.
 *
 * Vercel turns this file into a single function at /api and `vercel.json`
 * rewrites every /api/* request to it, so Express still receives the original
 * path (e.g. /api/activities) and its own router takes over from there.
 */
import { app } from '../server/app.js';

export default function handler(req, res) {
  return app(req, res);
}
