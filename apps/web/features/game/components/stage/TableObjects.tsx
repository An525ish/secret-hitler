import type { CSSProperties } from 'react';
import { Gavel, Landmark } from 'lucide-react';
import type { Office, Vote } from '@secret-hitler/core';
import { FlipIn, VoteCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import type { Orientation, Point } from '../../utils/seats';

/**
 * Inline seat vars for `seat-at`, `on-table` and `cam-label`: `--px --py --lx --ly`, or with
 * `prefix = 'from-'` the point an `on-table` object enters from.
 */
export function pointVars(
  at: Record<Orientation, Point>,
  prefix: '' | 'from-' = '',
): CSSProperties {
  return {
    [`--${prefix}px`]: at.portrait.x,
    [`--${prefix}py`]: at.portrait.y,
    [`--${prefix}lx`]: at.landscape.x,
    [`--${prefix}ly`]: at.landscape.y,
  } as CSSProperties;
}

const OFFICE = {
  president: { label: 'President', icon: Landmark, look: 'bg-brass text-ink-950 shadow-card' },
  chancellor: { label: 'Chancellor', icon: Gavel, look: 'surface-paper' },
} as const;

/**
 * The physical placards: they slide to the next seat when the office passes. A ghost (60 %)
 * marks the viewer's pick before the server makes it real.
 */
export function Placard({
  office,
  at,
  ghost = false,
}: {
  office: Office;
  at: CSSProperties;
  ghost?: boolean;
}) {
  const { label, icon: Icon, look } = OFFICE[office];
  return (
    <span
      aria-hidden
      style={at}
      className={cn(
        'on-table pointer-events-none flex items-center gap-1 rounded-sm px-2 py-1 font-display text-xs font-bold tracking-widest uppercase starting:scale-150 starting:opacity-0',
        look,
        ghost && 'opacity-60',
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.5} />
      {label}
    </span>
  );
}

/**
 * A ballot in front of a seat: a kraft back once cast (`vote` null), face up after the election.
 * `flip` turns it over on mount, for an election that arrived while the table was watching.
 */
export function Ballot({
  at,
  vote,
  flip,
}: {
  at: CSSProperties;
  vote: Vote | null;
  flip: boolean;
}) {
  return (
    <span aria-hidden style={at} className="on-table pointer-events-none starting:opacity-0">
      {vote === null ? (
        <Back className="w-7" />
      ) : flip ? (
        <FlipIn size="xs">
          <VoteCard vote={vote} size="xs" />
        </FlipIn>
      ) : (
        <VoteCard vote={vote} size="xs" />
      )}
    </span>
  );
}

/** A face-down card on the table, sized like the piles so it visibly comes off the deck. */
export function CardBack({
  at,
  leaving,
  onGone,
}: {
  at: CSSProperties;
  leaving: boolean;
  onGone: () => void;
}) {
  return (
    <span
      aria-hidden
      style={at}
      onAnimationEnd={leaving ? onGone : undefined}
      className={cn('on-table pointer-events-none [--travel:600ms]', leaving && 'fade-away')}
    >
      <Back className="w-[8cqmin]" />
    </span>
  );
}

/** The draw or discard pile with its count: "Deck 9", "Discard 5". */
export function Pile({ label, count, at }: { label: string; count: number; at: CSSProperties }) {
  return (
    <p
      style={at}
      className="seat-at pointer-events-none flex flex-col items-center gap-1 text-badge whitespace-nowrap text-paper-muted"
    >
      <Back
        className={cn(
          'w-[8cqmin] shadow-[2px_2px_0_var(--color-ink-950),4px_4px_0_var(--color-ink-700)]',
          count === 0 && 'opacity-30 shadow-none',
        )}
      />
      <span>
        {label} {count}
      </span>
    </p>
  );
}

/** Kraft card back with no face behind it: table objects never carry a policy. */
function Back({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn('surface-back block aspect-5/7 rounded-sm border shadow-card', className)}
    />
  );
}
