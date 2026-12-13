import { Router } from 'express';
import { asyncHandler } from '@/core/utils/asyncHandler';
import { login, register } from './auth.controller';

const router = Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));

export default router;
