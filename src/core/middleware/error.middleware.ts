import type { ErrorRequestHandler, RequestHandler } from 'express';
import { env } from '@/core/config/env';
import { ApiError } from '@/core/errors/ApiError';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 11000
  ) {
    res.status(409).json({
      error: 'Resource already exists',
    });
    return;
  }

  console.error(err);

  const detail = err instanceof Error ? err.message : String(err);
  res.status(500).json({
    error: 'Internal server error',
    ...(!env.isProd ? { detail } : {}),
  });
};
