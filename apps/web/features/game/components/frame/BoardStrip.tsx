'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { BoardView, Party, Power } from '@secret-hitler/core';
import { CHAOS_AT, FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN } from '@secret-hitler/core';
import { POWER_META, ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { BoardsPanel } from './BoardsPanel';

type Props = { board: BoardView; tier: 'compact' | 'medium' };

const TOTAL: Record<Party, number> = {
  liberal: LIBERAL_POLICIES_TO_WIN,
  fascist: FASCIST_POLICIES_TO_WIN,
};

/** The board in words. The pips are decoration, so this is what screen readers get. */
function summary(board: BoardView): string {
  const next = board.powers[board.fascist] ?? null;
  return [
    `Liberal ${board.liberal} of ${TOTAL.liberal}.`,
    `Fascist ${board.fascist} of ${TOTAL.fascist}.`,
    `Election tracker ${board.electionTracker} of ${CHAOS_AT}.`,
    next && `Next Fascist policy: ${POWER_META[next].label}.`,
    board.vetoUnlocked && 'Veto unlocked.',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * The board as pips for phones and tablets: one button that drops the full `BoardsPanel`.
 * Filled pips are faction surfaces with their pattern, and each row starts with its emblem,
 * so faction never rests on color.
 */
export function BoardStrip({ board, tier }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const summaryId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const medium = tier === 'medium';

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  return (
    <section aria-label="Board" className="flex h-full min-w-0 flex-1 items-center">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-describedby={summaryId}
        aria-label={open ? 'Hide the board' : 'Show the board'}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 min-w-0 items-center gap-3 rounded-card px-2 py-1 transition-[scale] duration-150 hover:bg-ink-800 active:scale-97"
      >
        <span aria-hidden className={cn('flex flex-col', medium ? 'gap-1.5' : 'gap-1')}>
          <PipRow party="liberal" enacted={board.liberal} powers={[]} medium={medium} />
          <PipRow party="fascist" enacted={board.fascist} powers={board.powers} medium={medium} />
        </span>
        <TrackerDots
          count={board.electionTracker}
          dot={medium ? 'size-2.5 border' : 'size-2 border'}
          className="gap-1"
        />
        <ChevronDown
          aria-hidden
          className={cn(
            'size-4 shrink-0 text-paper-muted transition-[rotate] duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      <span id={summaryId} hidden>
        {summary(board)}
      </span>
      <BoardsPanel id={panelId} board={board} open={open} anchorRef={toggleRef} onClose={close} />
    </section>
  );
}

/**
 * One faction's pips. Phones show the next Fascist slot's power from 375 px up; tablets label the
 * row and show every power.
 */
function PipRow({
  party,
  enacted,
  powers,
  medium,
}: {
  party: Party;
  enacted: number;
  powers: readonly (Power | null)[];
  medium: boolean;
}) {
  const { label, icon: Icon, surface } = ROLE_META[party];
  const total = TOTAL[party];

  return (
    <span className="flex items-center gap-1.5">
      <Icon className={cn('shrink-0 text-paper-muted', medium ? 'size-4' : 'size-3')} />
      {medium && (
        <span className="w-[5.5rem] font-display text-sm font-bold tracking-wider whitespace-nowrap text-paper uppercase">
          {label} {enacted}/{total}
        </span>
      )}
      <span className="flex gap-1">
        {Array.from({ length: total }, (_, i) => {
          const power = i >= enacted ? (powers[i] ?? null) : null;
          const PowerIcon = power && (medium || i === enacted) ? POWER_META[power].icon : null;
          return (
            <span
              key={i}
              className={cn(
                'grid shrink-0 place-items-center rounded-xs border',
                medium ? 'size-4' : 'size-3',
                i < enacted ? surface : 'border-dashed border-paper/30',
              )}
            >
              {PowerIcon && (
                <PowerIcon
                  className={cn(
                    'size-full p-px text-paper/70',
                    !medium && 'hidden @[23.4375rem]:block',
                  )}
                />
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}

/** Failed elections, filled from the left. Decoration only: callers say the count in text. */
export function TrackerDots({
  count,
  dot,
  className,
}: {
  count: number;
  /** Size and border width of each dot. */
  dot: string;
  /** The gap between dots. */
  className: string;
}) {
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center', className)}>
      {Array.from({ length: CHAOS_AT }, (_, i) => (
        <span
          key={i}
          className={cn(
            'rounded-pill',
            dot,
            i < count ? 'border-brass bg-brass' : 'border-ink-600',
          )}
        />
      ))}
    </span>
  );
}
