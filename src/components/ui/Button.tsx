import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#9a1647] text-white hover:bg-[#83113b] active:bg-[#6e0d31] disabled:bg-[#ddb4c3]',
  secondary:
    'bg-white text-[#333333] border border-[#dcdcdc] hover:border-[#930a41]/60 hover:text-[#930a41] disabled:text-zinc-400 disabled:hover:border-[#dcdcdc]',
  ghost:
    'bg-transparent text-[#555555] hover:bg-zinc-100 hover:text-[#222222] disabled:text-zinc-300',
  danger: 'bg-[#b40048] text-white hover:bg-[#921041] disabled:bg-rose-300',
  success: 'bg-[#0a50a7] text-white hover:bg-[#084493] disabled:bg-blue-300',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-[3px] gap-1.5',
  md: 'h-9 px-4 text-sm rounded-[3px] gap-1.5',
  lg: 'h-10 px-5 text-sm rounded-[3px] gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
