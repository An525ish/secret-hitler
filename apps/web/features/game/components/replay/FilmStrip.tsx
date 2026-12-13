'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { filmFrames } from '../../utils/filmStrip';
import { nameOf } from '../../utils/view';
import { ICON_BUTTON } from '../frame/GameMenu';
import { CastFrame } from './CastFrame';
import { FilmFrame } from './FilmFrame';

type Props = {
  game: PlayerView;
  /** The room's seats: the medallions. */
  roster: readonly LobbySeat[];
  tier: Tier;
  /** A short box (a phone on its side): the round buttons flank the strip, so frames keep the height. */
  short?: boolean;
  className?: string;
};

type Move = 'first' | 'prev' | 'next' | 'last';

const FRAME_WIDTH: Record<Tier, string> = {
  compact: 'w-[78cqw]',
  medium: 'w-60',
  wide: 'w-64',
};

/** The cast lists both teams, so it takes more room where there is some. */
const CAST_WIDTH: Record<Tier, string> = {
  compact: 'w-[78cqw]',
  medium: 'w-72',
  wide: 'w-80',
};

const STEP_BUTTON = cn(
  ICON_BUTTON,
  'self-center hover:text-paper disabled:pointer-events-none disabled:opacity-40',
);

const KEYS: Partial<Record<string, Move>> = {
  ArrowLeft: 'prev',
  ArrowRight: 'next',
  Home: 'first',
  End: 'last',
};

/** Each frame's scroll position: its left edge relative to the first frame. */
function frameLefts(list: HTMLOListElement): number[] {
  const items = Array.from(list.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  const start = items[0]?.offsetLeft ?? 0;
  return items.map((li) => li.offsetLeft - start);
}

/** Moves relative to where the strip is now, so a strip scrolled to its end never gets stuck. */
function scrollFrames(
  scroller: HTMLElement | null,
  list: HTMLOListElement | null,
  move: Move,
  reduced: boolean,
) {
  if (!scroller || !list) return;
  const lefts = frameLefts(list);
  const at = scroller.scrollLeft;
  const left = {
    first: 0,
    prev: lefts.findLast((l) => l < at - 1) ?? 0,
    next: lefts.find((l) => l > at + 1) ?? scroller.scrollWidth,
    last: scroller.scrollWidth,
  }[move];
  scroller.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
}

/** The frame at the strip's start edge; the last one once the strip is scrolled to its end. */
function currentFrame(scroller: HTMLElement, list: HTMLOListElement): number {
  const lefts = frameLefts(list);
  const at = scroller.scrollLeft;
  if (at >= scroller.scrollWidth - scroller.clientWidth - 1) return lefts.length - 1;
  const gaps = lefts.map((l) => Math.abs(l - at));
  return gaps.indexOf(Math.min(...gaps));
}

/**
 * The game replay: one frame per round, then the cast. Swipe (native scroll snap), the round
 * buttons, or Arrow, Home and End on the strip. The strip shrinks to its tray: a long round
 * scrolls inside its own frame, so the frame's edges and the round buttons always show.
 */
export function FilmStrip({ game, roster, tier, short = false, className }: Props) {
  const frames = useMemo(() => filmFrames(game), [game]);
  const reduced = useReducedMotion();
  const scroller = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);

  const last = frames.length - 1;
  const current = Math.min(index, last);

  if (frames.length === 0) return null;

  const move = (to: Move) => scrollFrames(scroller.current, list.current, to, reduced);
  const frameClass =
    'surface-paper flex shrink-0 snap-start flex-col gap-2 overflow-y-auto overscroll-y-contain rounded-sm p-3';
  const who = (id: PlayerId) => ({
    name: nameOf(game, id),
    avatar: roster.find((s) => s.id === id)?.avatar ?? 0,
  });

  const onKeyDown = (e: KeyboardEvent) => {
    const to = KEYS[e.key];
    if (!to) return;
    e.preventDefault();
    move(to);
  };

  const prev = (
    <button
      type="button"
      aria-label="Previous round"
      disabled={current <= 0}
      onClick={() => move('prev')}
      className={STEP_BUTTON}
    >
      <ChevronLeft className="size-5" />
    </button>
  );
  const next = (
    <button
      type="button"
      aria-label="Next round"
      disabled={current >= last}
      onClick={() => move('next')}
      className={STEP_BUTTON}
    >
      <ChevronRight className="size-5" />
    </button>
  );
  const count = (
    <span aria-hidden className="min-w-[4ch] text-center tabular-nums">
      {current + 1} / {frames.length}
    </span>
  );

  return (
    <div
      className={cn(
        '@container min-h-0 text-sm',
        short
          ? 'grid grid-cols-[auto_minmax(0,1fr)_auto] gap-1 text-paper-muted'
          : 'flex flex-col gap-2',
        className,
      )}
    >
      {short && prev}
      <section
        ref={scroller}
        aria-label="Game replay"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onScroll={() => {
          if (scroller.current && list.current) {
            setIndex(currentFrame(scroller.current, list.current));
          }
        }}
        className="film-sprockets relative min-h-0 snap-x snap-mandatory scroll-px-3 overflow-x-auto overscroll-x-contain bg-local px-3 font-typewriter motion-safe:scroll-smooth"
      >
        <ol ref={list} className="flex h-full w-max items-stretch gap-3">
          {frames.map((frame) => {
            switch (frame.kind) {
              case 'round':
              case 'chaos':
                return (
                  <FilmFrame
                    key={frame.key}
                    frame={frame}
                    who={who}
                    className={cn(frameClass, FRAME_WIDTH[tier])}
                  />
                );
              case 'cast':
                return (
                  <CastFrame
                    key={frame.key}
                    frame={frame}
                    who={who}
                    className={cn(frameClass, CAST_WIDTH[tier])}
                  />
                );
              default: {
                const unreachable: never = frame;
                return unreachable;
              }
            }
          })}
        </ol>
      </section>
      {short ? (
        <div className="flex flex-col items-center self-center">
          {next}
          {count}
        </div>
      ) : (
        <div className="flex shrink-0 items-center justify-center gap-2 text-paper-muted">
          {prev}
          {count}
          {next}
        </div>
      )}
    </div>
  );
}
