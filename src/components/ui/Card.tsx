import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[2px] border border-[#e5e5e5] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]',
        className,
      )}
      {...rest}
    />
  );
}
