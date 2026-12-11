import { Category } from '../api/types';

/** How each category looks in the UI. */
export const CATEGORY_STYLE: Record<Category, { label: string; emoji: string; gradient: string; badge: string }> = {
  concert: { label: 'Concert', emoji: '🎤', gradient: 'from-fuchsia-500 to-indigo-600', badge: 'bg-fuchsia-100 text-fuchsia-700' },
  conference: { label: 'Conference', emoji: '🎓', gradient: 'from-sky-500 to-blue-700', badge: 'bg-sky-100 text-sky-700' },
  sports: { label: 'Sports', emoji: '🏏', gradient: 'from-emerald-500 to-teal-700', badge: 'bg-emerald-100 text-emerald-700' },
  theatre: { label: 'Theatre', emoji: '🎭', gradient: 'from-amber-500 to-rose-600', badge: 'bg-amber-100 text-amber-800' },
};
