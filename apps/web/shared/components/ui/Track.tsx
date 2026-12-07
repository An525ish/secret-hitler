'use client';

import { Zap } from 'lucide-react';
import type { Party, Power } from '@secret-hitler/core';
import { CHAOS_AT, FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN } from '@secret-hitler/core';
import { InsigniaSvg, PolicyFaceSvg } from '../art';
import { POWER_META, ROLE_META } from '../../constants/game';
import { useSettled } from '../../hooks/useSettled';
import { cn } from '../../utils/cn';
import { stampsIn } from '../../utils/settled';

type Props = {
  party: Party;
  enacted: number;
  /** Fascist only: the power on each slot (index 0 = first policy). */
  powers?: readonly (Power | null)[];
  vetoUnlocked?: boolean;
  /** Short slots for the in-game board, where vertical space is tight; insignia shrink to fit. */
  compact?: boolean;
  /**
   * The first slot that stamps in when the board appears; earlier ones sit still. Defaults to
   * `enacted`, so only policies enacted while it is on screen stamp. `--stamp-delay` holds them.
   */
  stampFrom?: number;
  className?: string;
};

const STAMP =
  'transition-[scale,rotate,opacity] duration-500 ease-spring delay-(--stamp-delay) starting:scale-175 starting:-rotate-12 starting:opacity-0 motion-reduce:delay-0';

const TINT: Record<Party, string> = {
  liberal: '[--board-tint:var(--color-liberal-deep)]',
  fascist: '[--board-tint:var(--color-fascist-deep)]',
};

const EMBLEM: Record<Party, string> = { liberal: 'text-liberal', fascist: 'text-fascist' };

/**
 * A policy track as a brass board: lacquer in a gold rule, the count on a split-flap numeral
 * that falls over when it changes, and a slot per policy. Enacted slots hold the policy card's
 * own face (`PolicyFaceSvg`); empty Fascist slots show their power on a medallion and the last
 * slot the laurel, the same insignia as the rails (`InsigniaSvg`).
 */
export function Track({
  party,
  enacted,
  powers = [],
  vetoUnlocked = false,
  compact = false,
  stampFrom,
  className,
}: Props) {
  const total = party === 'liberal' ? LIBERAL_POLICIES_TO_WIN : FASCIST_POLICIES_TO_WIN;
  const { label, icon: Icon } = ROLE_META[party];
  const settled = useSettled(enacted, stampFrom);

  return (
    <section
      aria-label={`${label} track: ${enacted} of ${total} policies`}
      className={cn('brass-board overflow-hidden p-2', TINT[party], className)}
    >
      <Icon className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square h-[150%] -translate-x-1/2 -translate-y-1/2 text-brass/6" />
      <p className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="flex min-w-0 items-center gap-1.5 font-display text-sm font-black tracking-[0.18em] uppercase">
          <Icon className={cn('size-4 shrink-0', EMBLEM[party])} />
          <span className="truncate foil">{label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {party === 'fascist' && vetoUnlocked && (
            <span className="text-badge font-semibold text-brass">Veto</span>
          )}
          <span className="flex items-center gap-0.5 text-[0.9375rem]">
            <span className="flap-tile h-[1.35em] w-[1.05em]">
              <span
                key={enacted}
                className={cn(stampsIn(enacted - 1, settled, enacted) && 'flap-turn')}
              >
                {enacted}
              </span>
            </span>
            <span className="font-display font-bold text-paper-muted">/{total}</span>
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
          const insignia = power ?? (isWin ? 'laurel' : null);
          const slotLabel = power ? POWER_META[power].label : isWin ? `${label}s win` : null;
          return (
            <li
              key={i}
              title={slotLabel ?? undefined}
              className={cn(
                'relative flex items-center justify-center board-slot',
                isWin && 'outline-1 outline-offset-1 outline-brass/70',
                compact ? 'h-9 @5xl:aspect-5/7 @5xl:h-auto' : 'aspect-5/7',
              )}
            >
              {filled ? (
                <span
                  className={cn(
                    'absolute inset-0 grid place-items-center',
                    stampsIn(i, settled, enacted) && STAMP,
                  )}
                >
                  <PolicyFaceSvg
                    policy={party}
                    className="h-full max-w-full rounded-[0.3rem] shadow-card"
                  />
                </span>
              ) : (
                insignia && (
                  <InsigniaSvg
                    name={insignia}
                    className={
                      compact
                        ? 'size-[calc(100%-0.375rem)] @5xl:aspect-square @5xl:h-auto @5xl:max-h-full @5xl:w-3/4'
                        : 'aspect-square max-h-full w-3/4'
                    }
                  />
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

/**
 * The election tracker as a brass gauge: a lamp per failed election, lit amber in turn, the
 * last one rimmed red and marked for chaos. A lamp flares once as it lights; lamps already lit
 * when the gauge appears sit still.
 */
export function ElectionTracker({ count, max = CHAOS_AT }: { count: number; max?: number }) {
  const settled = useSettled(count);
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
      <span
        aria-hidden
        className="flex items-center gap-2 rounded-pill border border-brass/30 bg-ink-950 px-2 py-1"
      >
        {Array.from({ length: max }, (_, i) => {
          const chaos = i === max - 1;
          return (
            <span key={i} className={cn('size-3.5 tracker-lamp', chaos && 'tracker-chaos')}>
              {i < count ? (
                <span
                  data-still={stampsIn(i, settled, count) ? undefined : ''}
                  className="tracker-glow"
                />
              ) : (
                chaos && <Zap className="size-2.5 text-fascist" />
              )}
            </span>
          );
        })}
      </span>
    </div>
  );
}
