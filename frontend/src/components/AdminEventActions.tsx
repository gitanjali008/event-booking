import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventItem } from '../api/types';

interface Props {
  event: EventItem;
  onAddSeats: (seats: number) => Promise<void>;
  onDelete: () => Promise<void>;
}

/** Edit / add seats / delete controls, shown only to admins. */
export function AdminEventActions({ event, onAddSeats, onDelete }: Props) {
  const [addingSeats, setAddingSeats] = useState(false);
  const [seats, setSeats] = useState('10');

  async function handleAddSeats(e: FormEvent) {
    e.preventDefault();
    await onAddSeats(Number(seats));
    setAddingSeats(false);
  }

  function handleDelete() {
    if (window.confirm(`Delete "${event.name}"? Its bookings will be removed too.`)) {
      void onDelete();
    }
  }

  return (
    <div className="space-y-2 border-t border-dashed border-slate-200 pt-3">
      <div className="flex gap-2 text-sm">
        <Link to={`/admin/events/${event.id}/edit`} className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-center font-medium text-slate-700 hover:bg-slate-50">
          Edit
        </Link>
        <button type="button" onClick={() => setAddingSeats((v) => !v)} className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
          Add seats
        </button>
        <button type="button" onClick={handleDelete} className="flex-1 rounded-md border border-rose-200 px-2 py-1.5 font-medium text-rose-600 hover:bg-rose-50">
          Delete
        </button>
      </div>
      {addingSeats && (
        <form onSubmit={handleAddSeats} className="flex gap-2">
          <input
            type="number"
            min={1}
            aria-label="Seats to add"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-24 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          />
          <button type="submit" className="flex-1 rounded-md bg-slate-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-900">
            Add {seats || 0} seats
          </button>
        </form>
      )}
    </div>
  );
}
