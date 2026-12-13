import type { Request, Response } from 'express';
import { env } from '@/core/config/env';

export function getHealth(_req: Request, res: Response): void {
  res.json({
    status: 'ok',
    stage: env.STAGE,
    time: new Date().toISOString(),
  });
}
