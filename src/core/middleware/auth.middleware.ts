import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/core/config/env';
import { ApiError } from '@/core/errors/ApiError';

interface TokenPayload extends jwt.JwtPayload {
  sub?: string;
  role?: 'user' | 'admin';
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or invalid authorization header');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw ApiError.unauthorized('Missing bearer token');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    if (!decoded.sub || (decoded.role !== 'user' && decoded.role !== 'admin')) {
      throw ApiError.unauthorized('Invalid token payload');
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw ApiError.unauthorized('Invalid or expired token');
  }
};
