import { Router } from 'express';
import { authenticate, currentUserId, requireAdmin } from '../../middleware/auth';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import * as bookingsService from '../bookings/bookings.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { parseId } from '../../utils/parseId';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from './events.schemas';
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

eventsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await eventsService.findEventOrThrow(parseId(req.params.id)));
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

eventsRouter.post(
  '/:id/book',
  asyncHandler(async (req, res) => {
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await bookingsService.bookTickets(currentUserId(req), parseId(req.params.id), tickets);
    res.status(201).json(booking);
  }),
);

eventsRouter.post(
  '/:id/add-seats',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { seats } = addSeatsSchema.parse(req.body);
    res.json(await eventsService.addSeats(parseId(req.params.id), seats));
  }),
);
