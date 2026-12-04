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
      className={cn('rounded-card border border-ink-700 bg-ink-900 p-2', className)}
    >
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
                'flex items-center justify-center rounded-md border',
                compact ? 'h-11' : 'aspect-5/7',
                filled ? cn(surface, 'border-2 text-paper') : 'border-dashed border-ink-600',
              )}
            >
              {filled ? (
                <Icon aria-hidden className={compact ? 'size-6' : 'size-1/2'} strokeWidth={1.75} />
              ) : (
                PowerIcon && (
                  <PowerIcon
                    aria-hidden
                    className={cn(compact ? 'size-5' : 'size-2/5', 'text-paper-muted')}
                  />
                )
              )}
              {slotLabel && !filled && <span className="sr-only">{slotLabel}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-1.5 flex justify-between px-0.5 text-badge text-paper-muted">
        <span className="font-display font-bold tracking-wider uppercase">{label}</span>
        {party === 'fascist' && vetoUnlocked && <span>Veto unlocked</span>}
      </p>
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
