import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import type { ToastMessage } from '../viewmodels/useEduPresenceViewModel';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const styles =
    toast.tone === 'error'
      ? 'border-red-200 bg-red-50 text-red-900'
      : toast.tone === 'info'
        ? 'border-slate-200 bg-white text-slate-900'
        : 'border-emerald-200 bg-emerald-50 text-emerald-900';

  const Icon =
    toast.tone === 'error' ? AlertCircle : toast.tone === 'info' ? Info : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-lg border px-4 py-3 text-sm shadow-sm transition-all ${styles}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded p-1 opacity-70 hover:opacity-100"
        aria-label="Fermer la notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
