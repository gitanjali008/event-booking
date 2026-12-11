import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { EventFormData, eventsApi } from '../api/endpoints';
import { CATEGORIES, Category } from '../api/types';
import { Alert } from '../components/Alert';
import { FormField, inputClass } from '../components/FormField';
import { CATEGORY_STYLE } from '../lib/categories';

interface FormState {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string; // "YYYY-MM-DDTHH:mm" in local time, as the datetime-local input uses
  price: string;
  seatsAvailable: string;
}

const EMPTY_FORM: FormState = { code: '', name: '', venue: '', category: 'concert', startsAt: '', price: '', seatsAvailable: '' };

/** Converts an ISO time to the local "YYYY-MM-DDTHH:mm" format the datetime-local input expects. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toApiData(form: FormState): EventFormData {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category,
    startsAt: new Date(form.startsAt).toISOString(),
    price: Number(form.price),
    seatsAvailable: Number(form.seatsAvailable),
  };
}

/** Admin form to create a new event or edit an existing one (when the URL has an :id). */
export function EventFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    eventsApi
      .get(Number(id))
      .then((event) =>
        setForm({
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          startsAt: toLocalInput(event.startsAt),
          price: String(event.price),
          seatsAvailable: String(event.seatsAvailable),
        }),
      )
      .catch((err) => setError(errorMessage(err)));
  }, [editing, id]);

  const set = (key: keyof FormState) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = toApiData(form);
      if (editing) {
        await eventsApi.update(Number(id), data);
      } else {
        await eventsApi.create(data);
      }
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link to="/" className="text-sm font-medium text-indigo-600 hover:underline">
        ← Back to events
      </Link>
      <form onSubmit={handleSubmit} className="mt-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{editing ? 'Edit event' : 'Create a new event'}</h1>

        {error && <Alert kind="error" message={error} />}

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Event code" value={form.code} onChange={set('code')} required placeholder="CONC-002" />
          <div className="sm:col-span-2">
            <FormField label="Event name" value={form.name} onChange={set('name')} required placeholder="Sunburn Festival" />
          </div>
        </div>
        <FormField label="Venue" value={form.venue} onChange={set('venue')} required placeholder="Vagator Beach, Goa" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Category" id="event-category">
            <select id="event-category" value={form.category} onChange={set('category')} className={inputClass}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_STYLE[category].emoji} {CATEGORY_STYLE[category].label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Date and time" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Ticket price (₹)" type="number" min={0} step="0.01" value={form.price} onChange={set('price')} required />
          <FormField label="Seats available" type="number" min={0} step={1} value={form.seatsAvailable} onChange={set('seatsAvailable')} required />
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Cancel
          </Link>
          <button type="submit" disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  );
}
