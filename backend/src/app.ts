import cors from 'cors';
import express, { Express } from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';

/** Builds the Express app. Kept separate from server.ts so tests can use it without opening a port. */
export function createApp(): Express {
  const app = express();
  app.use(cors({ origin: env.clientUrl }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(errorHandler);
  return app;
}
