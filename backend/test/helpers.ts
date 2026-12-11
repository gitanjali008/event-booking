import { Event, User } from '@prisma/client';
import { prisma } from '../src/db/prisma';
import { signToken } from '../src/modules/auth/token';

/** Empties every table so each test starts from a clean database. */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

let userCounter = 0;

/** Creates a user directly in the database and returns it with a valid login token. */
export async function createUserWithToken(role: 'USER' | 'ADMIN' = 'USER'): Promise<{ user: User; token: string }> {
  userCounter += 1;
  const user = await prisma.user.create({
    data: { name: `Test ${role} ${userCounter}`, email: `user${userCounter}@test.com`, passwordHash: 'not-used', role },
  });
  return { user, token: signToken({ userId: user.id, role: user.role }) };
}

/** A date the given number of days from now. Negative numbers give a past date. */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

let eventCounter = 0;

/** Valid data for creating an event through the API. */
export function eventInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: 'Coldplay Live',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    startsAt: daysFromNow(30).toISOString(),
    price: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event directly in the database (skips API validation, so past events are possible). */
export async function createEvent(overrides: Partial<Event> = {}): Promise<Event> {
  eventCounter += 1;
  return prisma.event.create({
    data: {
      code: `DB-${eventCounter}`,
      name: 'Tech Conference',
      venue: 'NIMHANS Convention Centre, Bengaluru',
      category: 'conference',
      startsAt: daysFromNow(10),
      price: 1000,
      seatsAvailable: 50,
      ...overrides,
    },
  });
}
