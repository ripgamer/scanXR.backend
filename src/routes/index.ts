import { Router } from 'express';
import healthRoutes from '@/modules/health/health.routes';
import v1Routes from './v1';

const router = Router();

router.use('/health', healthRoutes);
router.use('/v1', v1Routes);

export default router;
