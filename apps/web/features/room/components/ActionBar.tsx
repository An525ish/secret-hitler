import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

/** The screen's one action. On phones it sticks to the bottom edge over a fade, in thumb reach. */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-5 max-sm:bg-ink-950 max-sm:px-5 max-sm:pt-2 max-sm:pb-safe max-sm:before:pointer-events-none max-sm:before:absolute max-sm:before:inset-x-0 max-sm:before:bottom-full max-sm:before:h-8 max-sm:before:bg-linear-to-t max-sm:before:from-ink-950 max-sm:before:to-transparent',
        className,
      )}
    >
      {children}
    </div>
  );
}
