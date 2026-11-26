import { AppError, notFound } from '../utils/errors.js';

export function apiNotFound(req, _res, next) {
  next(notFound(`API route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({
      error: { message: error.message, ...(error.details ? { details: error.details } : {}) },
    });
  }

  const message = String(error?.message || '');

  if (message.includes('UNIQUE constraint failed')) {
    return res.status(409).json({
      error: { message: 'A record with those details already exists.' },
    });
  }
  if (message.startsWith('CHECK constraint failed')) {
    return res.status(400).json({
      error: { message: 'One or more submitted values are invalid.' },
    });
  }
  if (message.includes('FOREIGN KEY constraint failed')) {
    return res.status(400).json({
      error: { message: 'That record references data that no longer exists.' },
    });
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body must be valid JSON.' } });
  }

  console.error('[api] unhandled error:', error);
  return res.status(500).json({
    error: { message: 'Something went wrong on our side. Please try again.' },
  });
}
