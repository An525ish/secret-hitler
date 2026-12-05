import { Trophy } from 'lucide-react';
import type { Party, Power } from '@secret-hitler/core';
import { CHAOS_AT, FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN } from '@secret-hitler/core';
import { POWER_META, ROLE_META } from '../../constants/game';
import { cn } from '../../utils/cn';

type Props = {
  party: Party;
  enacted: number;
  /** Fascist only: the power on each slot (index 0 = first policy). */
  powers?: readonly (Power | null)[];
  vetoUnlocked?: boolean;
  /** Square slots for the in-game board, where vertical space is tight. */
  compact?: boolean;
  className?: string;
};

const BOARD: Record<Party, string> = { liberal: 'board-liberal', fascist: 'board-fascist' };

export function Track({
  party,
  enacted,
  powers = [],
  vetoUnlocked = false,
  compact = false,
  className,
}: Props) {
  const total = party === 'liberal' ? LIBERAL_POLICIES_TO_WIN : FASCIST_POLICIES_TO_WIN;
  const { label, icon: Icon, surface } = ROLE_META[party];

  return (
    <section
      aria-label={`${label} track: ${enacted} of ${total} policies`}
      className={cn(
        'relative isolate overflow-hidden rounded-card border p-2',
        BOARD[party],
        className,
      )}
    >
      <Icon className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square h-[150%] -translate-x-1/2 -translate-y-1/2 text-paper/8" />
      <p className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="flex items-center gap-1.5 font-display text-sm font-black tracking-[0.18em] text-paper uppercase">
          <Icon className="size-4" />
          {label}
        </span>
        <span className="text-badge text-paper-muted">
          {party === 'fascist' && vetoUnlocked && <span className="mr-2 text-brass">Veto</span>}
          <span className="font-display font-bold tracking-wider">
            {enacted}/{total}
          </span>
        </span>
      </p>
      <ol
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => {
          const filled = i < enacted;
          const isWin = i === total - 1;
          const power = powers[i] ?? null;
          const PowerIcon = power ? POWER_META[power].icon : isWin ? Trophy : null;
          const slotLabel = power ? POWER_META[power].label : isWin ? `${label}s win` : null;
          return (
            <li
              key={i}
              title={slotLabel ?? undefined}
              className={cn(
                'slot-recess relative flex items-center justify-center rounded-md',
                !filled && 'border border-dashed border-paper/25',
                isWin && 'ring-1 ring-brass/60',
                compact ? 'h-9 @5xl:aspect-5/7 @5xl:h-auto' : 'aspect-5/7',
              )}
            >
              {filled ? (
                <span
                  className={cn(
                    surface,
                    'absolute -inset-px grid place-items-center rounded-md border-2 text-paper shadow-card',
                    'transition-[scale,rotate,opacity] duration-500 ease-spring starting:scale-175 starting:-rotate-12 starting:opacity-0',
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute inset-1 rounded-sm border border-paper/30"
                  />
                  <Icon className="size-3/5 max-h-7 @5xl:max-h-none" />
                </span>
              ) : (
                PowerIcon && (
                  <PowerIcon className={cn('text-paper/55', compact ? 'size-5' : 'size-2/5')} />
                )
              )}
              {slotLabel && !filled && <span className="sr-only">{slotLabel}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function ElectionTracker({ count, max = CHAOS_AT }: { count: number; max?: number }) {
  return (
    <div
      role="meter"
      aria-label="Election tracker"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={count}
      aria-valuetext={`${count} of ${max} failed elections`}
      className="flex items-center gap-2 text-badge text-paper-muted"
    >
      <span>Election tracker</span>
      <span className="flex gap-1.5">
        {Array.from({ length: max }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              'size-3 rounded-pill border-2',
              i < count ? 'border-fascist bg-fascist' : 'border-ink-600',
            )}
          />
        ))}
      </span>
    </div>
  );
}
