import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';
import { CreateEventInput } from './events.schemas';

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
