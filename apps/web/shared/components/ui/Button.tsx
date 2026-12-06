import type { ComponentProps, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export const BUTTON_BASE =
  'relative inline-flex cursor-pointer select-none items-center justify-center gap-2 overflow-hidden rounded-pill font-display font-bold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-60';

const PRINT_PRESS =
  'shadow-print active:translate-y-1 active:shadow-none disabled:active:translate-y-0 disabled:active:shadow-print';

const SOFT_PRESS = 'transition-transform duration-150 active:scale-97 disabled:active:scale-100';

export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: cn('foil-surface text-ink-950 hover:brightness-105', PRINT_PRESS),
  secondary: cn('border-2 border-brass/35 bg-ink-900 text-paper hover:border-brass', SOFT_PRESS),
  ghost: cn('text-paper hover:text-brass', SOFT_PRESS),
  danger: cn('bg-fascist-deep text-paper hover:bg-hitler', PRINT_PRESS),
};

/** Padding lives here, not in the base, so `icon` (a square, label in `aria-label`) can drop it. */
export const BUTTON_SIZES = {
  md: 'min-h-12 px-6 text-lg',
  lg: 'min-h-14 px-6 text-xl',
  icon: 'size-12 shrink-0',
} as const;

type Props = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  size?: keyof typeof BUTTON_SIZES;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)}
      {...rest}
    >
      {loading ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : icon}
      {children}
    </button>
  );
}
