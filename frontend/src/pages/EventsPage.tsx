import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { EventFilters, eventsApi } from '../api/endpoints';
import { EventItem } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Alert } from '../components/Alert';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';

type Notice = { kind: 'success' | 'error'; message: string } | null;

const hasFilters = (filters: EventFilters) => Object.values(filters).some(Boolean);

export function EventsPage() {
  const { user, isAdmin } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventFilters>({});
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);

  const loadEvents = useCallback(async (activeFilters: EventFilters) => {
    setLoading(true);
    try {
      setEvents(hasFilters(activeFilters) ? await eventsApi.search(activeFilters) : await eventsApi.listUpcoming());
    } catch (err) {
      setNotice({ kind: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(filters);
  }, [filters, loadEvents]);

  /** Runs an action, shows the result, then reloads the list so seat counts are fresh. */
  async function run(action: () => Promise<unknown>, successMessage: string) {
    try {
      await action();
      setNotice({ kind: 'success', message: successMessage });
    } catch (err) {
      setNotice({ kind: 'error', message: errorMessage(err) });
    }
    await loadEvents(filters);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Hi {user?.name.split(' ')[0]}, what's next? 👋</h1>
        <p className="mt-1 text-slate-500">Upcoming concerts, conferences, matches and shows.</p>
      </div>

      <SearchFilters onSearch={setFilters} />

      {notice && <Alert kind={notice.kind} message={notice.message} onClose={() => setNotice(null)} />}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <p className="text-4xl" aria-hidden>
            🔍
          </p>
          <p className="mt-3 font-semibold text-slate-700">No events found</p>
          <p className="text-sm text-slate-500">{hasFilters(filters) ? 'Try different filters.' : 'Check back soon!'}</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onBook={(tickets) => run(() => eventsApi.book(event.id, tickets), `Booked ${tickets} ticket(s) for ${event.name} 🎉`)}
              onAddSeats={(seats) => run(() => eventsApi.addSeats(event.id, seats), `Added ${seats} seats to ${event.name}`)}
              onDelete={() => run(() => eventsApi.remove(event.id), `Deleted ${event.name}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
