import { EventItem } from '../api/types';
import { CATEGORY_STYLE } from '../lib/categories';
import { formatDateTime, formatPrice } from '../lib/format';
import { AdminEventActions } from './AdminEventActions';
import { BookingControl } from './BookingControl';

const FEW_SEATS_LEFT = 10;

interface Props {
  event: EventItem;
  isAdmin: boolean;
  onBook: (tickets: number) => Promise<void>;
  onAddSeats: (seats: number) => Promise<void>;
  onDelete: () => Promise<void>;
}

function SeatsBadge({ seats }: { seats: number }) {
  if (seats === 0) return <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Sold out</span>;
  if (seats <= FEW_SEATS_LEFT)
    return <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">Only {seats} left!</span>;
  return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">{seats} seats left</span>;
}

export function EventCard({ event, isAdmin, onBook, onAddSeats, onDelete }: Props) {
  const style = CATEGORY_STYLE[event.category];

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`relative bg-gradient-to-br ${style.gradient} px-5 py-6 text-white`}>
        <span className="absolute right-4 top-3 text-4xl opacity-80" aria-hidden>
          {style.emoji}
        </span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">{style.label}</span>
        <h3 className="mt-3 pr-10 text-lg font-bold leading-snug">{event.name}</h3>
        <p className="mt-1 text-xs text-white/75">#{event.code}</p>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <dl className="space-y-1.5 text-sm text-slate-600">
          <div className="flex gap-2">
            <dt aria-label="Date">📅</dt>
            <dd>{formatDateTime(event.startsAt)}</dd>
          </div>
          <div className="flex gap-2">
            <dt aria-label="Venue">📍</dt>
            <dd>{event.venue}</dd>
          </div>
        </dl>

        <div className="flex items-center justify-between">
          <span className="text-xl font-bold text-slate-900">{formatPrice(event.price)}</span>
          <SeatsBadge seats={event.seatsAvailable} />
        </div>

        <div className="mt-auto space-y-3">
          <BookingControl event={event} onBook={onBook} />
          {isAdmin && <AdminEventActions event={event} onAddSeats={onAddSeats} onDelete={onDelete} />}
        </div>
      </div>
    </article>
  );
}
