import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-[#E5E5E0] bg-white shadow-[0_1px_2px_rgba(24,24,27,0.03)]',
        className,
      )}
      {...rest}
    />
  );
}
