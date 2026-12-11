import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { parseId } from '../../utils/parseId';
import { createEventSchema, searchEventsSchema, updateEventSchema } from './events.schemas';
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

eventsRouter.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const event = await eventsService.updateEvent(parseId(req.params.id), updateEventSchema.parse(req.body));
    res.json(event);
  }),
);

eventsRouter.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await eventsService.deleteEvent(parseId(req.params.id));
    res.status(204).send();
  }),
);
