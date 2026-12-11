import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createEvent, createUserWithToken, daysFromNow, eventInput, resetDatabase } from './helpers';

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

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ name: 'Later', startsAt: daysFromNow(20) });
    await createEvent({ name: 'Past', startsAt: daysFromNow(-2) });
    await createEvent({ name: 'Sooner', startsAt: daysFromNow(3) });

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.map((event: { name: string }) => event.name)).toEqual(['Sooner', 'Later']);
  });

  it('requires a login token', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent({ name: 'Coldplay Live', venue: 'DY Patil Stadium', category: 'concert', price: 4000, startsAt: daysFromNow(5) });
    await createEvent({ name: 'React India', venue: 'Goa Convention Hall', category: 'conference', price: 1500, startsAt: daysFromNow(15) });
    await createEvent({ name: 'IPL Final', venue: 'Chinnaswamy Stadium', category: 'sports', price: 2500, startsAt: daysFromNow(25) });
  });

  async function search(query: Record<string, string>): Promise<string[]> {
    const res = await request(app).get('/api/events/search').query(query).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    return res.body.map((event: { name: string }) => event.name);
  }

  it('finds events by part of the name, ignoring case', async () => {
    expect(await search({ name: 'coldplay' })).toEqual(['Coldplay Live']);
  });

  it('finds events by venue', async () => {
    expect(await search({ venue: 'stadium' })).toEqual(['Coldplay Live', 'IPL Final']);
  });

  it('finds events by category', async () => {
    expect(await search({ category: 'conference' })).toEqual(['React India']);
  });

  it('finds events within a date range', async () => {
    const from = daysFromNow(10).toISOString();
    const to = daysFromNow(20).toISOString();

    expect(await search({ from, to })).toEqual(['React India']);
  });

  it('finds events within a price range', async () => {
    expect(await search({ minPrice: '2000', maxPrice: '4000' })).toEqual(['Coldplay Live', 'IPL Final']);
  });

  it('combines several filters', async () => {
    expect(await search({ venue: 'stadium', maxPrice: '3000' })).toEqual(['IPL Final']);
  });

  it('only returns upcoming events, like the main list', async () => {
    await createEvent({ name: 'Coldplay 2020', category: 'concert', startsAt: daysFromNow(-100) });

    expect(await search({ name: 'coldplay' })).toEqual(['Coldplay Live']);
  });

  it('returns every upcoming event when no filters are given', async () => {
    expect(await search({})).toHaveLength(3);
  });

  it('rejects an invalid filter value', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 'cheap' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });
});
