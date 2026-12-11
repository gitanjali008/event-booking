import { FormEvent, useId, useState } from 'react';
import { EventItem } from '../api/types';
import { bookingBlockReason } from '../lib/eventRules';

interface Props {
  event: EventItem;
  onBook: (tickets: number) => Promise<void>;
}

/** Ticket quantity picker plus "Book" button. Disabled when the event is sold out or has started. */
export function BookingControl({ event, onBook }: Props) {
  const inputId = useId();
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const blockReason = bookingBlockReason(event);
  if (blockReason) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-lg bg-slate-200 px-4 py-2 font-medium text-slate-500">
        {blockReason}
      </button>
    );
  }

  function validationError(tickets: number): string | null {
    if (!Number.isInteger(tickets) || tickets < 1) return 'Choose at least 1 ticket';
    if (tickets > event.seatsAvailable) return `Only ${event.seatsAvailable} seats left`;
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const tickets = Number(quantity);
    const problem = validationError(tickets);
    setError(problem);
    if (problem) return;

    setBusy(true);
    try {
      await onBook(tickets);
      setQuantity('1');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <div className="flex items-end gap-2">
        <div className="w-20">
          <label htmlFor={inputId} className="mb-1 block text-xs font-medium text-slate-500">
            Tickets
          </label>
          <input
            id={inputId}
            type="number"
            min={1}
            max={event.seatsAvailable}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2 py-2 text-center focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? 'Booking…' : 'Book'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      )}
    </form>
  );
}
