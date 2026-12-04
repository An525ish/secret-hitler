import type { ComponentProps, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export const BUTTON_BASE =
  'relative inline-flex cursor-pointer select-none items-center justify-center gap-2 overflow-hidden rounded-pill px-6 font-display font-bold uppercase tracking-wide transition-[transform,background-color,border-color] duration-150 active:scale-97 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brass text-ink-950 hover:bg-brass-strong',
  secondary: 'border-2 border-ink-600 bg-ink-800 text-paper hover:border-paper-muted',
  ghost: 'text-paper hover:bg-ink-800',
  danger: 'border-2 border-fascist bg-fascist-deep text-paper hover:bg-hitler',
};

export const BUTTON_SIZES = { md: 'min-h-12 text-lg', lg: 'min-h-14 text-xl' } as const;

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
