import { User } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { createEvent, createUserWithToken, daysFromNow, resetDatabase } from './helpers';

const app = createApp();
let adminToken: string;
let user: User;
let userToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  ({ user, token: userToken } = await createUserWithToken('USER'));
});

async function seatsLeft(eventId: number): Promise<number> {
  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  return event.seatsAvailable;
}

function book(eventId: number, body: unknown, token = userToken) {
  return request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send(body as object);
}

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the booking and reduces the seats available', async () => {
    const event = await createEvent({ price: 750, seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 1500,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
    });
    expect(await seatsLeft(event.id)).toBe(8);
  });

  it('allows booking every remaining seat', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsLeft(event.id)).toBe(0);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -2 }],
    ['a fraction of a ticket', { tickets: 1.5 }],
    ['text instead of a number', { tickets: 'two' }],
    ['no ticket count', {}],
  ])('rejects %s and leaves the seats unchanged', async (_label, body) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await book(event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('rejects more tickets than the seats available and leaves the seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 4 });

    const res = await book(event.id, { tickets: 5 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/only 4 seats? (are )?available/i);
    expect(await seatsLeft(event.id)).toBe(4);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('returns 404 for an event that does not exist', async () => {
    const res = await book(99999, { tickets: 1 });

    expect(res.status).toBe(404);
  });

  it('requires a login token', async () => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  function addSeats(eventId: number, body: unknown, token = adminToken) {
    return request(app).post(`/api/events/${eventId}/add-seats`).set('Authorization', `Bearer ${token}`).send(body as object);
  }

  it('lets an admin add seats to an event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
    expect(await seatsLeft(event.id)).toBe(60);
  });

  it.each([[{ seats: 0 }], [{ seats: -5 }], [{ seats: 2.5 }], [{}]])('rejects %o', async (body) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, body);

    expect(res.status).toBe(400);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('does not let a normal user add seats', async () => {
    const event = await createEvent();

    const res = await addSeats(event.id, { seats: 5 }, userToken);

    expect(res.status).toBe(403);
  });

  it('returns 404 for an event that does not exist', async () => {
    const res = await addSeats(99999, { seats: 5 });

    expect(res.status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  function myBookings(token = userToken) {
    return request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
  }

  it("returns only the logged-in user's bookings, newest first, with event details", async () => {
    const first = await createEvent({ name: 'First Event' });
    const second = await createEvent({ name: 'Second Event' });
    const { token: otherToken } = await createUserWithToken('USER');
    await book(first.id, { tickets: 1 });
    await book(second.id, { tickets: 2 });
    await book(first.id, { tickets: 1 }, otherToken);

    const res = await myBookings();

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((b: { event: { name: string } }) => b.event.name)).toEqual(['Second Event', 'First Event']);
    expect(res.body.every((b: { userId: number }) => b.userId === user.id)).toBe(true);
  });

  it('keeps the total price from booking time even if the ticket price changes later', async () => {
    const event = await createEvent({ price: 500 });
    await book(event.id, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set('Authorization', `Bearer ${adminToken}`).send({ price: 900 });

    const res = await myBookings();

    expect(res.body[0].totalPrice).toBe(1000);
  });

  it('requires a login token', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  function cancel(bookingId: number, token = userToken) {
    return request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
  }

  it('cancels the booking and returns its tickets to the seats available', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 3 })).body;

    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'CANCELLED', cancelledAt: expect.any(String) });
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('does not let another user cancel the booking', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 3 })).body;
    const { token: otherToken } = await createUserWithToken('USER');

    const res = await cancel(booking.id, otherToken);

    expect(res.status).toBe(403);
    expect(await seatsLeft(event.id)).toBe(7);
  });

  it('cannot cancel the same booking twice', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 3 })).body;
    await cancel(booking.id);

    const res = await cancel(booking.id);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already cancelled/i);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 5 });
    const booking = await prisma.booking.create({
      data: { userId: user.id, eventId: event.id, tickets: 2, totalPrice: 2000 },
    });

    const res = await cancel(booking.id);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsLeft(event.id)).toBe(5);
  });

  it('returns 404 for a booking that does not exist', async () => {
    const res = await cancel(99999);

    expect(res.status).toBe(404);
  });
});
