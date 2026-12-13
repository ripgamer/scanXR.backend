import type { Request, Response } from 'express';
import { ApiError } from '@/core/errors/ApiError';
import * as authService from './auth.service';

function isValidEmail(email: string): boolean {
  const atIndex = email.indexOf('@');
  const dotIndex = email.lastIndexOf('.');
  return (
    email.length >= 3 &&
    email.length <= 254 &&
    atIndex > 0 &&
    dotIndex > atIndex + 1 &&
    dotIndex < email.length - 1
  );
}

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password } = (req.body ?? {}) as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  };

  if (typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 100) {
    throw ApiError.badRequest('Name must be a string between 1 and 100 characters');
  }

  if (typeof email !== 'string' || !isValidEmail(email.trim().toLowerCase())) {
    throw ApiError.badRequest('Valid email is required');
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw ApiError.badRequest('Password must be a string between 8 and 128 characters');
  }

  const result = await authService.register({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });

  res.status(201).json(result);
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = (req.body ?? {}) as {
    email?: unknown;
    password?: unknown;
  };

  if (typeof email !== 'string' || !isValidEmail(email.trim().toLowerCase())) {
    throw ApiError.badRequest('Valid email is required');
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw ApiError.badRequest('Password must be at least 8 characters');
  }

  const result = await authService.login({
    email: email.trim().toLowerCase(),
    password,
  });

  res.json(result);
}
