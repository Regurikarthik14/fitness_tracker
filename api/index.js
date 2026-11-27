/**
 * Vercel serverless entry point.
 *
 * Vercel turns this file into a single function at /api and `vercel.json`
 * rewrites every /api/* request to it. On some runtimes that rewrite also
 * rewrites `req.url` down to `/api`, which would leave Express with no route to
 * match, so the client sends its original path in `X-Api-Path` and we restore
 * it here. Locally the path is already correct and this is a no-op.
 */
import { app } from '../server/app.js';

function restorePath(req) {
  const original = req.headers['x-api-path'];
  if (typeof original !== 'string' || !original.startsWith('/api/')) return;
  if (original.includes('..')) return;

  const collapsed = req.url === '/' || req.url === '/api' || req.url === '/api/';
  if (!collapsed) return;

  const queryIndex = req.url.indexOf('?');
  req.url = queryIndex === -1 ? original : `${original}${req.url.slice(queryIndex)}`;
}

export default function handler(req, res) {
  restorePath(req);
  return app(req, res);
}
