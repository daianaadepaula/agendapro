import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { Toast as ToastType } from '@/types';

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertCircle,
};

const styles = {
  success: 'border-teal-500/40 bg-teal-950/80 text-teal-300',
  error: 'border-rose-500/40 bg-rose-950/80 text-rose-300',
  info: 'border-sky-500/40 bg-sky-950/80 text-sky-300',
  warning: 'border-amber-500/40 bg-amber-950/80 text-amber-300',
};

export function ToastContainer() {
  const toasts = useStore((s) => s.toasts);
  const removeToast = useStore((s) => s.removeToast);

  return (
    <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-3 w-80">
      {toasts.map((toast: ToastType) => {
        const Icon = icons[toast.type];
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur-md animate-in slide-in-from-right duration-300 ${styles[toast.type]}`}
          >
            <Icon className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <p className="flex-1 text-sm text-slate-100">{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-200 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
