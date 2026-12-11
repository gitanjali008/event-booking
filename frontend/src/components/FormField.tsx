import { InputHTMLAttributes, ReactNode, useId } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  children?: ReactNode;
}

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

/** A labelled text input. Pass children instead to render a custom control (e.g. a select). */
export function FormField({ label, children, ...inputProps }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={inputProps.id ?? id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children ?? <input id={id} className={inputClass} {...inputProps} />}
    </div>
  );
}
