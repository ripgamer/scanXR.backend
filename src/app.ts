import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from '@/core/middleware/error.middleware';
import { requestLogger } from '@/core/middleware/logger.middleware';
import routes from '@/routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
