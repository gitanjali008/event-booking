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

describe('GET /api/events/:id', () => {
  it('returns one event by id', async () => {
    const event = await createEvent({ name: 'Single Event' });

    const res = await request(app).get(`/api/events/${event.id}`).set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'Single Event' });
  });

  it('returns 404 for an event that does not exist', async () => {
    const res = await request(app).get('/api/events/99999').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(404);
  });

  it('rejects an id that is not a number', async () => {
    const res = await request(app).get('/api/events/abc').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update some of the details', async () => {
    const event = await createEvent({ name: 'Old name', price: 1000 });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New name', price: 1200 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'New name', price: 1200, venue: event.venue });
  });

  it('allows keeping the same event code', async () => {
    const event = await createEvent({ code: 'SAME-1' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'SAME-1', name: 'Renamed' });

    expect(res.status).toBe(200);
  });

  it("rejects changing the code to another event's code", async () => {
    await createEvent({ code: 'TAKEN-1' });
    const event = await createEvent({ code: 'MINE-1' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'TAKEN-1' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code .*already exists/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const res = await request(app).put('/api/events/99999').set('Authorization', `Bearer ${adminToken}`).send({ name: 'X' });

    expect(res.status).toBe(404);
  });

  it('rejects invalid values', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seatsAvailable: -10 });

    expect(res.status).toBe(400);
  });

  it('does not let a normal user update events', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', `Bearer ${userToken}`).send({ name: 'X' });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(204);
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${adminToken}`);
    expect(list.body).toHaveLength(0);
  });

  it('returns 404 for an event that does not exist', async () => {
    const res = await request(app).delete('/api/events/99999').set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });

  it('does not let a normal user delete events', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });
});
