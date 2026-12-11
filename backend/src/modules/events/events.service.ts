import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas';

/** Prisma's error code for "a unique field already has this value". */
const UNIQUE_CONSTRAINT_FAILED = 'P2002';

const SOONEST_FIRST = { startsAt: 'asc' } as const;

/**
 * Runs a database write and turns a duplicate event code into a clear 409 error.
 * The database's unique index is the real guard, so two admins saving at once cannot both win.
 */
async function rejectDuplicateCode<T>(code: string | undefined, write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_CONSTRAINT_FAILED) {
      throw AppError.conflict(`Event code "${code}" already exists`);
    }
    throw error;
  }
}

export async function findEventOrThrow(id: number): Promise<Event> {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw AppError.notFound('Event not found');
  }
  return event;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  return rejectDuplicateCode(input.code, () => prisma.event.create({ data: input }));
}

export async function updateEvent(id: number, input: UpdateEventInput): Promise<Event> {
  await findEventOrThrow(id);
  return rejectDuplicateCode(input.code, () => prisma.event.update({ where: { id }, data: input }));
}

export async function addSeats(id: number, seats: number): Promise<Event> {
  await findEventOrThrow(id);
  return prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } });
}

export async function deleteEvent(id: number): Promise<void> {
  await findEventOrThrow(id);
  await prisma.event.delete({ where: { id } });
}

/** All events that have not started yet, soonest first. */
export async function listUpcomingEvents(): Promise<Event[]> {
  return prisma.event.findMany({ where: { startsAt: { gt: new Date() } }, orderBy: SOONEST_FIRST });
}

/**
 * Upcoming events matching every filter given. Text filters match part of
 * the value, ignoring letter case (SQLite's LIKE is case-insensitive).
 */
export async function searchEvents(filters: SearchEventsInput): Promise<Event[]> {
  const now = new Date();
  const earliest = filters.from && filters.from > now ? filters.from : now;

  return prisma.event.findMany({
    where: {
      name: filters.name ? { contains: filters.name } : undefined,
      venue: filters.venue ? { contains: filters.venue } : undefined,
      category: filters.category,
      startsAt: { gt: earliest, lte: filters.to },
      price: { gte: filters.minPrice, lte: filters.maxPrice },
    },
    orderBy: SOONEST_FIRST,
  });
}
