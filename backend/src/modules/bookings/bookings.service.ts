import { Booking } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';

export const BookingStatus = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const;

/** Rounds to 2 decimal places so totals like 3 x 99.99 don't show floating-point noise. */
function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function seatsMessage(seats: number): string {
  return seats === 1 ? 'Only 1 seat is available' : `Only ${seats} seats are available`;
}

/**
 * Books tickets for a user. Everything runs in one transaction, so the seat
 * count and the booking record are always saved together or not at all.
 */
export async function bookTickets(userId: number, eventId: number, tickets: number): Promise<Booking> {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    if (event.startsAt <= new Date()) {
      throw AppError.badRequest('This event has already started and can no longer be booked');
    }
    if (tickets > event.seatsAvailable) {
      throw AppError.badRequest(seatsMessage(event.seatsAvailable));
    }

    // Only decrease seats if there are still enough. This protects against
    // two people booking the last seats at the same moment.
    const { count } = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (count === 0) {
      throw AppError.badRequest('Not enough seats available');
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        // Price is copied at booking time, so later price changes don't affect this booking.
        totalPrice: roundMoney(event.price * tickets),
        status: BookingStatus.CONFIRMED,
      },
    });
  });
}
