import { z } from 'zod';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

const futureDate = z.coerce
  .date({ invalid_type_error: 'Enter a valid date and time' })
  .refine((date) => date.getTime() > Date.now(), 'Event date and time must be in the future');

export const createEventSchema = z.object({
  code: z.string().trim().min(1, 'Event code is required').max(30),
  name: z.string().trim().min(1, 'Name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: futureDate,
  price: z.number().nonnegative('Price cannot be negative'),
  seatsAvailable: z.number().int('Seats must be a whole number').nonnegative('Seats cannot be negative'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
