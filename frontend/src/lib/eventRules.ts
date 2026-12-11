import { Booking, EventItem } from '../api/types';

/** These mirror the backend's business rules, so the UI can disable buttons before the user clicks. */

export function hasStarted(event: EventItem, now: Date = new Date()): boolean {
  return new Date(event.startsAt).getTime() <= now.getTime();
}

export function isSoldOut(event: EventItem): boolean {
  return event.seatsAvailable <= 0;
}

/** Why an event cannot be booked right now, or null if it can be. */
export function bookingBlockReason(event: EventItem, now: Date = new Date()): string | null {
  if (hasStarted(event, now)) return 'Already started';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}

/** A booking can be cancelled once, and only before its event starts. */
export function canCancel(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.event, now);
}
