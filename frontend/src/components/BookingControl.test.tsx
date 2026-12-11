import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { daysFromNow, makeEvent } from '../test/factories';
import { BookingControl } from './BookingControl';

describe('BookingControl', () => {
  it('books the chosen number of tickets', async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);
    render(<BookingControl event={makeEvent({ seatsAvailable: 10 })} onBook={onBook} />);

    const quantity = screen.getByLabelText(/tickets/i);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '3');
    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(3);
  });

  it('disables the button and says so when the event is sold out', () => {
    render(<BookingControl event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button when the event has already started', () => {
    render(<BookingControl event={makeEvent({ startsAt: daysFromNow(-1) })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });

  it('does not book more tickets than the seats available', async () => {
    const onBook = vi.fn();
    render(<BookingControl event={makeEvent({ seatsAvailable: 4 })} onBook={onBook} />);

    const quantity = screen.getByLabelText(/tickets/i);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '9');
    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/only 4 seats/i);
  });
});
