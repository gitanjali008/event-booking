import { prisma } from '../src/db/prisma';

/** Empties every table so each test starts from a clean database. */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
