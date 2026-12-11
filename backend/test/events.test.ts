import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createUserWithToken, daysFromNow, eventInput, resetDatabase } from './helpers';

const app = createApp();
let adminToken: string;
let userToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const input = eventInput({ code: 'COLD-2027' });

    const res = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(input);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      code: 'COLD-2027',
      name: input.name,
      venue: input.venue,
      category: 'concert',
      startsAt: input.startsAt,
      price: 2500,
      seatsAvailable: 100,
    });
  });

  it('requires a login token', async () => {
    const res = await request(app).post('/api/events').send(eventInput());

    expect(res.status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).post('/api/events').set('Authorization', 'Bearer not-a-real-token').send(eventInput());

    expect(res.status).toBe(401);
  });

  it('does not let a normal user create events', async () => {
    const res = await request(app).post('/api/events').set('Authorization', `Bearer ${userToken}`).send(eventInput());

    expect(res.status).toBe(403);
  });

  it('rejects a duplicate event code with a clear error', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(eventInput({ code: 'DUP-1' }));

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(eventInput({ code: 'DUP-1' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code .*already exists/i);
  });

  it.each([
    ['an unknown category', { category: 'party' }],
    ['a negative price', { price: -1 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['a missing name', { name: '' }],
    ['an invalid date', { startsAt: 'tomorrow-ish' }],
    ['a date in the past', { startsAt: daysFromNow(-1).toISOString() }],
  ])('rejects %s', async (_label, overrides) => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(eventInput(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });
});
