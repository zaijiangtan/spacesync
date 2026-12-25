import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * 统一下拉框组件：修复 macOS 浏览器原生 <select> 在固定高度下文字贴顶的问题，
 * 并保持跨平台垂直居中与统一箭头视觉。
 */
export function Select({ className, wrapperClassName, children, ...rest }: SelectProps) {
  return (
    <div className={cn('relative inline-flex items-center', wrapperClassName)}>
      <select
        className={cn(
          'h-9 w-full appearance-none rounded-lg border border-zinc-200 bg-white pr-8 pl-3 py-0 text-sm leading-normal text-zinc-900 transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
        aria-hidden="true"
      />
    </div>
  );
}
