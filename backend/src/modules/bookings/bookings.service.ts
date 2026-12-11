import { Booking, Event } from '@prisma/client';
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

export type BookingWithEvent = Booking & { event: Event };

/** The user's own bookings, newest first, each with its event details. */
export async function listUserBookings(userId: number): Promise<BookingWithEvent[]> {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
  });
}

/**
 * Cancels a booking: only by the user who made it, only before the event
 * starts, and only once. The tickets go back to the event's seats.
 */
export async function cancelBooking(userId: number, bookingId: number): Promise<Booking> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!booking) {
      throw AppError.notFound('Booking not found');
    }
    if (booking.userId !== userId) {
      throw AppError.forbidden('You can only cancel your own bookings');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw AppError.badRequest('This booking is already cancelled');
    }
    if (booking.event.startsAt <= new Date()) {
      throw AppError.badRequest('The event has already started, so this booking cannot be cancelled');
    }

    // Only a CONFIRMED booking is changed, so two cancel requests at once cannot return the seats twice.
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
    });
    if (count === 0) {
      throw AppError.badRequest('This booking is already cancelled');
    }
    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    return tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
  });
}
