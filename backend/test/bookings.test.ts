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
