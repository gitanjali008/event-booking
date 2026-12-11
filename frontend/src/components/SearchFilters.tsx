import { FormEvent, useState } from 'react';
import { EventFilters } from '../api/endpoints';
import { CATEGORIES } from '../api/types';
import { CATEGORY_STYLE } from '../lib/categories';
import { FormField, inputClass } from './FormField';

interface Props {
  onSearch: (filters: EventFilters) => void;
}

const EMPTY: EventFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Search bar plus optional extra filters (category, dates, price). */
export function SearchFilters({ onSearch }: Props) {
  const [filters, setFilters] = useState<EventFilters>(EMPTY);
  const [showMore, setShowMore] = useState(false);

  const set = (key: keyof EventFilters) => (e: { target: { value: string } }) =>
    setFilters((current) => ({ ...current, [key]: e.target.value }));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Dates from the picker are local days; send them as full ISO times covering the whole day.
    onSearch({
      ...filters,
      from: filters.from ? new Date(`${filters.from}T00:00`).toISOString() : '',
      to: filters.to ? new Date(`${filters.to}T23:59:59`).toISOString() : '',
    });
  }

  function handleReset() {
    setFilters(EMPTY);
    onSearch({});
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          aria-label="Search by event name"
          placeholder="Search events… e.g. Arijit, IPL, React"
          value={filters.name}
          onChange={set('name')}
          className={`${inputClass} sm:flex-1`}
        />
        <input aria-label="Venue" placeholder="Venue or city" value={filters.venue} onChange={set('venue')} className={`${inputClass} sm:w-56`} />
        <div className="flex gap-2">
          <button type="submit" className="flex-1 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Search
          </button>
          <button type="button" onClick={() => setShowMore((v) => !v)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
            {showMore ? 'Fewer filters' : 'More filters'}
          </button>
        </div>
      </div>

      {showMore && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FormField label="Category" id="filter-category">
            <select id="filter-category" value={filters.category} onChange={set('category')} className={inputClass}>
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_STYLE[category].emoji} {CATEGORY_STYLE[category].label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="From date" type="date" value={filters.from} onChange={set('from')} />
          <FormField label="To date" type="date" value={filters.to} onChange={set('to')} />
          <FormField label="Min price (₹)" type="number" min={0} value={filters.minPrice} onChange={set('minPrice')} />
          <FormField label="Max price (₹)" type="number" min={0} value={filters.maxPrice} onChange={set('maxPrice')} />
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="button" onClick={handleReset} className="text-sm font-medium text-indigo-600 hover:underline">
              Clear all filters
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
