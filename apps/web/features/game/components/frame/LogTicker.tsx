'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ScrollText, X } from 'lucide-react';
import type { PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { LogList } from '../log/LogList';

type Props = {
  game: PlayerView;
  tier: Tier;
  /** Takes the closed line's place, left of the toggle, whenever it renders anything. */
  cover?: ReactNode;
};

const TYPE: Record<Tier, string> = {
  compact: 'text-[0.8125rem]',
  medium: 'text-[0.8125rem]',
  wide: 'text-[0.9375rem]',
};

/** Opens upward over the stage from the caption, which is the positioned ancestor. */
const DRAWER: Record<Tier, string> = {
  compact: 'inset-x-2 h-[calc(var(--stage-h,20rem)*0.6)]',
  medium: 'inset-x-4 h-[calc(var(--stage-h,20rem)*0.6)]',
  wide: 'left-4 w-[min(28rem,calc(100%-2rem))] h-[calc(var(--stage-h,20rem)*0.5)]',
};

/**
 * The full public log, always mounted so screen readers and tests read every line. Closed, it
 * shows the newest line (a claim as its slip), unless `cover` has something in its place;
 * open, it is a scrollable drawer that follows the newest entry.
 */
export function LogTicker({ game, tier, cover }: Props) {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) scrollerRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div
      className={cn('group/log flex min-w-0 flex-1 items-center gap-1', TYPE[tier])}
      onKeyDown={(e) => {
        if (!open || e.key !== 'Escape') return;
        setOpen(false);
        toggleRef.current?.focus();
      }}
    >
      {cover !== undefined && (
        <div data-cover className="flex min-w-0 flex-1 items-center empty:hidden">
          {cover}
        </div>
      )}
      {/*
        Remounts on toggle, so the drawer opens on the newest line. Only the drawer follows: the
        closed line already shows the newest entry, and scrolling it would force a layout per entry.
      */}
      <div
        key={open ? 'drawer' : 'line'}
        ref={scrollerRef}
        id={drawerId}
        tabIndex={open ? -1 : undefined}
        className={cn(
          'leading-snug [&_ol]:[font-size:inherit] [&_ol]:[line-height:inherit]',
          open
            ? cn(
                'absolute bottom-full mb-2 overflow-y-auto overscroll-contain rounded-sm shadow-sheet',
                'transition-[translate,opacity] duration-250 ease-spring starting:translate-y-6 starting:opacity-0',
                DRAWER[tier],
              )
            : cn(
                'relative flex h-11 min-w-0 flex-1 items-center overflow-hidden [&_li]:truncate [&_li:not(:last-child)]:sr-only',
                // Covered, the line is still read out.
                'group-has-[[data-cover]>*]/log:sr-only',
              ),
        )}
      >
        <LogList
          game={game}
          label="Game log"
          follow={open}
          bare={!open}
          className={open ? undefined : 'min-w-0 flex-1'}
        />
      </div>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={drawerId}
        aria-label={open ? 'Hide the log' : 'Show the log'}
        onClick={() => setOpen((o) => !o)}
        className="ml-auto grid size-11 shrink-0 place-items-center rounded-pill text-paper-muted transition-transform duration-150 hover:text-paper active:scale-97"
      >
        {open ? (
          <X aria-hidden className="size-5" />
        ) : (
          <ScrollText aria-hidden className="size-5" />
        )}
      </button>
    </div>
  );
}
