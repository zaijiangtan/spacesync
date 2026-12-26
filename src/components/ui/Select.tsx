import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id?: string;
  'aria-label'?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  wrapperClassName?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3 text-sm',
};

/**
 * 纯自定义下拉选择组件（无原生 <select>），彻底解决 macOS/WebKit 下文字贴顶与双箭头问题。
 * 支持点击外部关闭、Escape 关闭与 aria-listbox 无障碍语义。
 */
export function Select({
  id,
  'aria-label': ariaLabel,
  value,
  options,
  onChange,
  placeholder = '请选择',
  disabled = false,
  size = 'md',
  className,
  wrapperClassName,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative inline-block text-left', wrapperClassName)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-[3px] border border-[#e0e0e0] bg-white text-left text-[#222222] transition-colors hover:border-[#9a1647]/60 focus:border-[#9a1647] focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400',
          SIZE_CLASSES[size],
          open && 'border-[#9a1647] ring-2 ring-[#9a1647]/10',
          className,
        )}
      >
        <span className="truncate leading-none">{selected?.label ?? placeholder}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform',
            open && 'rotate-180 text-[#930a41]',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 z-50 mt-1 max-h-60 min-w-full w-max max-w-xs overflow-y-auto rounded-[4px] border border-[#e5e5e5] bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.1)]"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors',
                    active
                      ? 'bg-[#fdf2f6] font-medium text-[#930a41]'
                      : 'text-[#333333] hover:bg-[#f6f6f5]',
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#930a41]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
