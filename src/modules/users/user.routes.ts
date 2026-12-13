import { Router } from 'express';
import { requireAuth } from '@/core/middleware/auth.middleware';
import { asyncHandler } from '@/core/utils/asyncHandler';
import { getMe, updateMe } from './user.controller';

const router = Router();

router.get('/me', requireAuth, asyncHandler(getMe));
router.patch('/me', requireAuth, asyncHandler(updateMe));

export default router;
