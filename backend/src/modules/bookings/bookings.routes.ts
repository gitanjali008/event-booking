import { Router } from 'express';
import { authenticate, currentUserId } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { parseId } from '../../utils/parseId';
import * as bookingsService from './bookings.service';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.listUserBookings(currentUserId(req)));
  }),
);

bookingsRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.cancelBooking(currentUserId(req), parseId(req.params.id)));
  }),
);
