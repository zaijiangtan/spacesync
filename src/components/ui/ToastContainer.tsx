import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useSpaceStore, type ToastType } from '@/store/useSpaceStore';
import { cn } from '@/lib/cn';

const TOAST_STYLE: Record<
  ToastType,
  { border: string; icon: typeof CheckCircle2; iconColor: string }
> = {
  success: {
    border: 'border-l-[#0a50a7]',
    icon: CheckCircle2,
    iconColor: 'text-[#0a50a7]',
  },
  error: {
    border: 'border-l-[#930a41]',
    icon: AlertCircle,
    iconColor: 'text-[#930a41]',
  },
  warning: {
    border: 'border-l-[#ce9c44]',
    icon: AlertTriangle,
    iconColor: 'text-[#b58129]',
  },
  info: {
    border: 'border-l-[#644d56]',
    icon: Info,
    iconColor: 'text-[#644d56]',
  },
};

export function ToastContainer() {
  const toasts = useSpaceStore((s) => s.toasts);
  const dismissToast = useSpaceStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const cfg = TOAST_STYLE[toast.type];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-[3px] border border-[#e5e5e5] border-l-[3px] bg-white px-3.5 py-3 shadow-lg',
              cfg.border,
            )}
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.iconColor)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium leading-snug text-[#222222]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-snug text-[#666666]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="关闭提示"
              className="rounded p-0.5 text-zinc-400 transition-colors hover:text-[#930a41]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
