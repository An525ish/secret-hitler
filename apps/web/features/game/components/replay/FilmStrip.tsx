'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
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
  /** `room.seats` or `table.seats`: the medallions. */
  roster: readonly LobbySeat[];
  tier: Tier;
  /** The TV: one frame every 5 s until the cast, paused while hovered or focused. */
  autoplay?: boolean;
  className?: string;
};

type Move = 'first' | 'prev' | 'next' | 'last';

const ADVANCE_MS = 5000;

const FRAME_WIDTH: Record<Tier, string> = {
  compact: 'w-[78cqw]',
  medium: 'w-60',
  wide: 'w-64',
  table: 'w-[22cqw]',
};

/** Frames size their text in `em`, so the TV only changes the base. */
const TYPE: Record<Tier, string> = {
  compact: 'text-sm',
  medium: 'text-sm',
  wide: 'text-sm',
  table: 'text-[2.6cqh]',
};

const STEP_BUTTON = cn(
  ICON_BUTTON,
  'hover:text-paper disabled:pointer-events-none disabled:opacity-40',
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
 * buttons, or Arrow, Home and End on the strip. The TV passes `autoplay`.
 */
export function FilmStrip({ game, roster, tier, autoplay = false, className }: Props) {
  const frames = useMemo(() => filmFrames(game), [game]);
  const reduced = useReducedMotion();
  const scroller = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const last = frames.length - 1;
  const current = Math.min(index, last);
  const playing = autoplay && (choice ?? (reduced ? 'pause' : 'play')) === 'play';
  const running = playing && current < last;
  const held = hovered || focused;

  useEffect(() => {
    if (!running || held) return;
    const timer = setTimeout(
      () => scrollFrames(scroller.current, list.current, 'next', reduced),
      ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [running, held, current, reduced]);

  if (frames.length === 0) return null;

  const move = (to: Move) => scrollFrames(scroller.current, list.current, to, reduced);
  const big = tier === 'table';
  const frameClass = cn(
    'surface-paper flex shrink-0 snap-start flex-col gap-2 rounded-sm p-3',
    FRAME_WIDTH[tier],
  );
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

  const toggle = () => {
    if (running) {
      setChoice('pause');
      return;
    }
    setChoice('play');
    if (current >= last) move('first');
  };

  return (
    <div className={cn('@container flex flex-col gap-2', TYPE[tier], className)}>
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
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="film-sprockets relative snap-x snap-mandatory scroll-px-3 overflow-x-auto overscroll-x-contain bg-local px-3 font-typewriter motion-safe:scroll-smooth"
      >
        <ol ref={list} className="flex w-max items-stretch gap-3">
          {frames.map((frame) => {
            switch (frame.kind) {
              case 'round':
              case 'chaos':
                return (
                  <FilmFrame
                    key={frame.key}
                    frame={frame}
                    who={who}
                    big={big}
                    className={frameClass}
                  />
                );
              case 'cast':
                return (
                  <CastFrame
                    key={frame.key}
                    frame={frame}
                    who={who}
                    big={big}
                    className={frameClass}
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
      <div className="flex items-center justify-center gap-2 text-paper-muted">
        <button
          type="button"
          aria-label="Previous round"
          disabled={current <= 0}
          onClick={() => move('prev')}
          className={STEP_BUTTON}
        >
          <ChevronLeft className="size-5" />
        </button>
        <span aria-hidden className="min-w-[4ch] text-center tabular-nums">
          {current + 1} / {frames.length}
        </span>
        <button
          type="button"
          aria-label="Next round"
          disabled={current >= last}
          onClick={() => move('next')}
          className={STEP_BUTTON}
        >
          <ChevronRight className="size-5" />
        </button>
        {autoplay && (
          <button
            type="button"
            aria-label={running ? 'Pause replay' : 'Play replay'}
            onClick={toggle}
            className={cn(ICON_BUTTON, 'hover:text-paper')}
          >
            {running ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
        )}
      </div>
    </div>
  );
}
