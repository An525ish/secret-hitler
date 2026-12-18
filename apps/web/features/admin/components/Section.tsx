import type { ReactNode } from 'react';

/** Surface shared by every admin card: a soft vertical fade on ink, one quiet hairline. */
export const CARD =
  'rounded-card bg-linear-to-b from-ink-900 to-ink-950 shadow-card ring-1 ring-ink-700 ring-inset';

type Props = { id: string; title: string; count?: number | undefined; children?: ReactNode };

/** Small caps label, a hairline running out to the right, then optional controls. */
export function SectionHeading({ id, title, count, children }: Props) {
  return (
    <div className="flex items-center gap-3">
      <h2
        id={id}
        className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-paper-muted uppercase"
      >
        {title}
        {count !== undefined && (
          <span className="rounded-pill bg-ink-800 px-2 py-0.5 text-paper tabular-nums ring-1 ring-ink-700 ring-inset">
            {count}
          </span>
        )}
      </h2>
      <span aria-hidden className="h-px flex-1 bg-ink-700" />
      {children}
    </div>
  );
}
