import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';
import { CreateEventInput, SearchEventsInput } from './events.schemas';

/** Prisma's error code for "a unique field already has this value". */
const UNIQUE_CONSTRAINT_FAILED = 'P2002';

function isDuplicateCodeError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_CONSTRAINT_FAILED;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  try {
    return await prisma.event.create({ data: input });
  } catch (error) {
    if (isDuplicateCodeError(error)) {
      throw AppError.conflict(`Event code "${input.code}" already exists`);
    }
    throw error;
  }
}

const SOONEST_FIRST = { startsAt: 'asc' } as const;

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
