import type { ReactNode } from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-medium text-zinc-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = '加载失败',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-medium text-rose-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-rose-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          重试
        </Button>
      )}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-[#E5E5E0] bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-16 rounded bg-zinc-200" />
        <div className="h-5 w-14 rounded bg-zinc-100" />
      </div>
      <div className="mt-3 h-5 w-2/3 rounded bg-zinc-200" />
      <div className="mt-2 h-4 w-full rounded bg-zinc-100" />
      <div className="mt-4 h-12 w-full rounded-lg bg-zinc-100" />
    </div>
  );
}
