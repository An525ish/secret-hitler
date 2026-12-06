'use client';

import { useId, type ReactNode } from 'react';
import { usePeekHold } from '../../hooks/usePeekHold';
import { cn } from '../../utils/cn';

type Props = {
  /** What is hidden, e.g. "your role". Rendered as "Hold to see your role". */
  subject: string;
  children: ReactNode;
  className?: string;
};

const HALVES = [
  { clip: '[clip-path:inset(0_50%_0_0)]', open: '-translate-x-1/3 -rotate-12' },
  // Overlaps the left half a little, so the closed seal shows no seam.
  { clip: '[clip-path:inset(0_0_0_48%)]', open: 'translate-x-1/3 rotate-12' },
] as const;

/** Brass ring, red wax, an embossed diamond: original art, no real insignia. */
function SealFace() {
  return (
    <span className="grid size-full place-items-center rounded-full foil-surface p-[9%]">
      <span className="grid size-full place-items-center wax-seal">
        <span className="grid size-[36%] rotate-45 place-items-center border-2 border-ink-950/35">
          <span className="size-[34%] bg-ink-950/35" />
        </span>
      </span>
    </span>
  );
}

/**
 * A sealed lacquer envelope. Held, the seal splits, the top flap folds away and the pocket drops
 * to a lip at the bottom edge, so whatever the guard shows rises out of it.
 */
function Envelope({ open }: { open: boolean }) {
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden rounded-card">
      <span
        className={cn(
          'absolute inset-0 rounded-card envelope transition-[translate] duration-250 ease-spring',
          open && 'translate-y-[calc(100%-3rem)]',
        )}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          <path d="M0 0L50 52L0 100Z M100 0L50 52L100 100Z" className="fill-ink-950/35" />
          <path d="M0 100L50 44L100 100Z" className="fill-ink-800" />
          <path
            d="M0 100L50 44L100 100"
            fill="none"
            vectorEffect="non-scaling-stroke"
            className="stroke-brass/40"
          />
        </svg>
        <span
          className={cn(
            'absolute inset-x-0 top-0 h-[56%] origin-top transition-[scale,opacity] duration-200 ease-out',
            open && 'scale-y-0 opacity-0',
          )}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="size-full drop-shadow-lg"
          >
            <path d="M0 0H100L50 100Z" className="fill-ink-700" />
            <path
              d="M0 0L50 100L100 0"
              fill="none"
              vectorEffect="non-scaling-stroke"
              className="stroke-brass/70"
            />
          </svg>
        </span>
        <span className="absolute top-[56%] left-1/2 size-[clamp(3rem,22cqw,4.5rem)] -translate-1/2">
          {HALVES.map(({ clip, open: split }) => (
            <span
              key={clip}
              className={cn(
                'absolute inset-0 transition-[translate,rotate,opacity] duration-200 ease-out',
                clip,
                open && cn(split, 'opacity-0'),
              )}
            >
              <SealFace />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/**
 * Secret content is only mounted while the user holds. Releasing, switching apps or losing
 * focus hides it again, so a glance over the shoulder or a screenshot later shows nothing.
 */
export function PeekGuard({ subject, children, className }: Props) {
  const { revealed, handlers } = usePeekHold();
  const contentId = useId();

  return (
    <div className={cn('@container relative isolate', className)}>
      <span
        aria-hidden
        className="absolute inset-0 rounded-card border border-brass/25 field-engraved"
      />
      <div id={contentId} aria-live="polite" className="relative z-10 size-full">
        {revealed && (
          <div className="pb-14 transition-[translate,opacity] duration-250 ease-spring starting:translate-y-1/3 starting:opacity-0">
            {children}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-expanded={revealed}
        aria-controls={contentId}
        {...handlers}
        className="no-callout absolute inset-0 z-20 touch-none rounded-card select-none active:scale-99"
      >
        <Envelope open={revealed} />
        {revealed ? (
          <span className="sr-only">Release to hide {subject}</span>
        ) : (
          <span className="absolute inset-x-2 top-[calc(56%+clamp(1.5rem,11cqw,2.25rem)+0.75rem)] text-center font-display text-sm leading-tight font-bold tracking-[0.16em] text-brass uppercase @[12rem]:text-base">
            Hold to see {subject}
          </span>
        )}
      </button>
    </div>
  );
}
