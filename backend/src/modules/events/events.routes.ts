import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { createEventSchema, searchEventsSchema } from './events.schemas';
import * as eventsService from './events.service';

export const eventsRouter = Router();

// Every events endpoint needs a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await eventsService.listUpcomingEvents());
  }),
);

eventsRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    res.json(await eventsService.searchEvents(searchEventsSchema.parse(req.query)));
  }),
);

eventsRouter.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const event = await eventsService.createEvent(createEventSchema.parse(req.body));
    res.status(201).json(event);
  }),
);
