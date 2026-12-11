import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

/**
 * In production the API also serves the built React app, so the whole
 * project runs as one service with one URL.
 */
describe('serving the frontend', () => {
  let frontendDir: string;

  beforeAll(() => {
    // A tiny stand-in for frontend/dist
    frontendDir = fs.mkdtempSync(path.join(os.tmpdir(), 'frontend-dist-'));
    fs.writeFileSync(path.join(frontendDir, 'index.html'), '<!doctype html><title>TicketTrail</title>');
    fs.mkdirSync(path.join(frontendDir, 'assets'));
    fs.writeFileSync(path.join(frontendDir, 'assets', 'app.js'), 'console.log("app");');
  });

  afterAll(() => {
    fs.rmSync(frontendDir, { recursive: true, force: true });
  });

  it('serves index.html at the root', async () => {
    const res = await request(createApp({ frontendDir })).get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('TicketTrail');
  });

  it('serves built asset files', async () => {
    const res = await request(createApp({ frontendDir })).get('/assets/app.js');

    expect(res.status).toBe(200);
    expect(res.text).toContain('console.log');
  });

  it('serves index.html for app routes so a page refresh works', async () => {
    const res = await request(createApp({ frontendDir })).get('/my-bookings');

    expect(res.status).toBe(200);
    expect(res.text).toContain('TicketTrail');
  });

  it('still answers unknown API routes with a JSON 404, not the app page', async () => {
    const res = await request(createApp({ frontendDir })).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });

  it('does not serve the frontend when no folder is configured', async () => {
    const res = await request(createApp({})).get('/');

    expect(res.status).toBe(404);
  });
});
