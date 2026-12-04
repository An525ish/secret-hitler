import { useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Props = {
  title: string;
  children: ReactNode;
  className?: string;
};

/** Bottom action area: where the current player's decision lives, within thumb reach. */
export function Sheet({ title, children, className }: Props) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      data-sheet
      className={cn(
        'rounded-t-sheet border-t border-ink-700 bg-ink-900 px-4 pt-3 pb-safe shadow-sheet',
        className,
      )}
    >
      <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-pill bg-ink-600" />
      <h2
        id={titleId}
        className="mb-4 text-center font-display text-xl font-bold tracking-wide uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
