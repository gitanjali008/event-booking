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

const optionalText = z.string().trim().min(1).optional();
const optionalAmount = z.coerce.number({ invalid_type_error: 'Must be a number' }).nonnegative().optional();
const optionalDate = z.coerce.date({ invalid_type_error: 'Must be a valid date' }).optional();

/** Query-string filters for GET /api/events/search. Every filter is optional. */
export const searchEventsSchema = z.object({
  name: optionalText,
  venue: optionalText,
  category: z.enum(EVENT_CATEGORIES).optional(),
  from: optionalDate,
  to: optionalDate,
  minPrice: optionalAmount,
  maxPrice: optionalAmount,
});

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;

/** For updates every field is optional: only the fields sent are changed. */
export const updateEventSchema = createEventSchema.partial();

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'Number of seats is required', invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat'),
});
