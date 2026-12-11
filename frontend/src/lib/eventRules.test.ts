import { describe, expect, it } from 'vitest';
import { daysFromNow, makeBooking, makeEvent } from '../test/factories';
import { bookingBlockReason, canCancel } from './eventRules';

describe('bookingBlockReason', () => {
  it('allows booking an upcoming event with seats left', () => {
    expect(bookingBlockReason(makeEvent())).toBeNull();
  });

  it('blocks booking when the event is sold out', () => {
    expect(bookingBlockReason(makeEvent({ seatsAvailable: 0 }))).toBe('Sold out');
  });

  it('blocks booking when the event has already started', () => {
    expect(bookingBlockReason(makeEvent({ startsAt: daysFromNow(-1) }))).toBe('Already started');
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking for an upcoming event', () => {
    expect(canCancel(makeBooking())).toBe(true);
  });

  it('does not allow cancelling a booking twice', () => {
    expect(canCancel(makeBooking({ status: 'CANCELLED' }))).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(canCancel(makeBooking({ event: makeEvent({ startsAt: daysFromNow(-1) }) }))).toBe(false);
  });
});
