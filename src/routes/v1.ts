import { Router } from 'express';
import { connectDB } from '@/core/db/connect';
import { asyncHandler } from '@/core/utils/asyncHandler';
import authRoutes from '@/modules/auth/auth.routes';
import healthRoutes from '@/modules/health/health.routes';
import userRoutes from '@/modules/users/user.routes';

const v1Router = Router();

v1Router.use('/health', healthRoutes);

v1Router.use(
  asyncHandler(async (_req, _res, next) => {
    await connectDB();
    next();
  }),
);

v1Router.use('/auth', authRoutes);
v1Router.use('/users', userRoutes);

export default v1Router;
