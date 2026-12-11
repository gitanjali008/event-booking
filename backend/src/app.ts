import cors from 'cors';
import express, { Express } from 'express';
import path from 'node:path';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { eventsRouter } from './modules/events/events.routes';

export interface AppOptions {
  /** Folder with the built React app. When set, the app is served alongside the API. */
  frontendDir?: string;
}

/** Builds the Express app. Kept separate from server.ts so tests can use it without opening a port. */
export function createApp({ frontendDir }: AppOptions = { frontendDir: env.frontendDir }): Express {
  const app = express();
  app.use(cors({ origin: env.clientUrl }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  // Any other /api path is a mistake: answer in JSON so it never falls through to the web page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (frontendDir) {
    app.use(express.static(frontendDir));
    // React Router handles pages like /my-bookings in the browser, so every
    // other GET returns index.html. This lets a page refresh work.
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
