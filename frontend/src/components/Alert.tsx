interface Props {
  kind: 'success' | 'error';
  message: string;
  onClose?: () => void;
}

const STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-rose-200 bg-rose-50 text-rose-800',
};

export function Alert({ kind, message, onClose }: Props) {
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${STYLES[kind]}`}>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="font-bold opacity-60 hover:opacity-100">
          ×
        </button>
      )}
    </div>
  );
}
