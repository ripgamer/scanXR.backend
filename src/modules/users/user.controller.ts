import type { Request, Response } from 'express';
import { ApiError } from '@/core/errors/ApiError';
import { getUserById, updateUserName } from './user.service';

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const user = await getUserById(req.user.id);
  res.json({ user });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const { name } = (req.body ?? {}) as { name?: unknown };
  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    throw ApiError.badRequest('Name must be a string between 1 and 100 characters');
  }

  const user = await updateUserName(req.user.id, name.trim());
  res.json({ user });
}
