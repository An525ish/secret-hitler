import type { ComponentProps } from 'react';
import { cn } from '../../utils/cn';

/** Shared field chrome. Focus uses the border only: no outline, no ring. */
export const INPUT_BASE =
  'field-engraved min-h-12 w-full rounded-card border-2 border-ink-700 px-4 text-lg text-paper placeholder:text-ink-600 outline-none ring-0 focus:border-brass focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 aria-invalid:border-fascist disabled:cursor-not-allowed disabled:opacity-60';

export function Input({ className, type = 'text', ...rest }: ComponentProps<'input'>) {
  return <input type={type} className={cn(INPUT_BASE, className)} {...rest} />;
}
