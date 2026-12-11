import { Booking, EventItem } from '../api/types';

const DAY = 24 * 60 * 60 * 1000;

export function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: 'EVT-1',
    name: 'Arijit Singh Live',
    venue: 'JLN Stadium, Delhi',
    category: 'concert',
    startsAt: daysFromNow(10),
    price: 1500,
    seatsAvailable: 20,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 1,
    userId: 1,
    eventId: 1,
    tickets: 2,
    totalPrice: 3000,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: makeEvent(),
    ...overrides,
  };
}
