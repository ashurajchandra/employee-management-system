import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRoutes, requireAuth } from './auth.js';
import { config } from './config.js';
import { errorHandler, HttpError } from './errors.js';
import { departmentRoutes } from './routes/departments.js';
import { employeeRoutes } from './routes/employees.js';

export function createApp(db) {
  const app = express();
  app.set('trust proxy', config.production ? 1 : false);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/departments', requireAuth, departmentRoutes(db));
  app.use('/api/employees', requireAuth, employeeRoutes(db));

  app.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use(errorHandler);
  return app;
}
