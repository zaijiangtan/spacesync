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
    <div className="flex flex-col items-center justify-center rounded-[2px] border border-dashed border-[#d4d4d4] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[3px] bg-[#fdf2f6] text-[#930a41]">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-medium text-[#222222]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#666666]">{description}</p>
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
      className="flex flex-col items-center justify-center rounded-[2px] border border-[#f2c6d4] border-t-2 border-t-[#930a41] bg-[#fdf2f6] px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[3px] bg-white text-[#930a41]">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#5a0628]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#930a41]">{message}</p>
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
    <div className="animate-pulse rounded-[2px] border border-[#e5e5e5] bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-16 rounded-[2px] bg-zinc-200" />
        <div className="h-4 w-12 rounded-[2px] bg-zinc-100" />
      </div>
      <div className="mt-3 h-5 w-2/3 rounded-[2px] bg-zinc-200" />
      <div className="mt-2 h-4 w-full rounded-[2px] bg-zinc-100" />
      <div className="mt-4 h-14 w-full rounded-[2px] bg-zinc-100" />
    </div>
  );
}
