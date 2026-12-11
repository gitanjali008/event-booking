import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { Booking } from '../api/types';
import { Alert } from '../components/Alert';
import { CATEGORY_STYLE } from '../lib/categories';
import { canCancel } from '../lib/eventRules';
import { formatDateTime, formatPrice } from '../lib/format';

function StatusBadge({ booking }: { booking: Booking }) {
  return booking.status === 'CONFIRMED' ? (
    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Confirmed</span>
  ) : (
    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Cancelled</span>
  );
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  async function load() {
    try {
      setBookings(await bookingsApi.mine());
    } catch (err) {
      setNotice({ kind: 'error', message: errorMessage(err) });
      setBookings([]);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCancel(booking: Booking) {
    if (!window.confirm(`Cancel your ${booking.tickets} ticket(s) for ${booking.event.name}?`)) return;
    try {
      await bookingsApi.cancel(booking.id);
      setNotice({ kind: 'success', message: 'Booking cancelled. Your seats have been released.' });
    } catch (err) {
      setNotice({ kind: 'error', message: errorMessage(err) });
    }
    await load();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-extrabold text-slate-900">My Bookings</h1>

      {notice && <Alert kind={notice.kind} message={notice.message} onClose={() => setNotice(null)} />}

      {bookings === null ? (
        <p className="text-slate-500">Loading your bookings…</p>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <p className="text-4xl" aria-hidden>
            🎫
          </p>
          <p className="mt-3 font-semibold text-slate-700">No bookings yet</p>
          <Link to="/" className="mt-2 inline-block text-sm font-semibold text-indigo-600 hover:underline">
            Browse events →
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const style = CATEGORY_STYLE[booking.event.category];
            return (
              <li
                key={booking.id}
                className={`flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center ${booking.status === 'CANCELLED' ? 'opacity-70' : ''}`}
              >
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${style.gradient} text-2xl`} aria-hidden>
                  {style.emoji}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900">{booking.event.name}</h2>
                    <StatusBadge booking={booking} />
                  </div>
                  <p className="text-sm text-slate-600">
                    📅 {formatDateTime(booking.event.startsAt)} · 📍 {booking.event.venue}
                  </p>
                  <p className="text-xs text-slate-400">
                    Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                  <p className="text-right">
                    <span className="block text-lg font-bold text-slate-900">{formatPrice(booking.totalPrice)}</span>
                    <span className="text-xs text-slate-500">{booking.tickets} ticket(s)</span>
                  </p>
                  {canCancel(booking) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(booking)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
