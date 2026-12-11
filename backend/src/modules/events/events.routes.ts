import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { createEventSchema } from './events.schemas';
import * as eventsService from './events.service';

export const eventsRouter = Router();

// Every events endpoint needs a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const event = await eventsService.createEvent(createEventSchema.parse(req.body));
    res.status(201).json(event);
  }),
);
