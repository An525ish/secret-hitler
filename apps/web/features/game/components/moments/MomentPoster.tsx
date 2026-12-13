'use client';

import { useEffect, useRef } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { MOMENT_MS, MOMENT_STAGE, type Moment, type MomentPosterProps } from '../../utils/moments';
import { nameOf } from '../../utils/view';
import { MomentBody } from './MomentBody';

/** The turn banner's sizes, so a caption moment reads like the headline it replaces. */
const LINE: Record<Tier, string> = {
  compact: 'text-[0.8125rem] @[22.5rem]:text-sm',
  medium: 'text-base',
  wide: 'text-lg',
};

/** One line per beat, for the turn banner. Public log facts only. */
function lineFor(moment: Moment, game: PlayerView): string {
  switch (moment.kind) {
    case 'vote': {
      const ballots = Object.values(moment.votes);
      const ja = ballots.filter((v) => v === 'ja').length;
      return `${moment.passed ? 'Elected' : 'Vote failed'}: ${ja} Ja, ${ballots.length - ja} Nein`;
    }
    case 'enact':
      return `${ROLE_META[moment.policy].label} policy enacted`;
    case 'execution':
      return `${nameOf(game, moment.targetId)} was executed`;
    case 'win':
      return `${moment.winner === 'liberal' ? 'Liberals' : 'Fascists'} win`;
    default: {
      const unreachable: never = moment;
      return unreachable;
    }
  }
}

/**
 * THE SLOT: what a big moment looks like. `full` covers the whole screen in a static ink
 * overlay with an Assembly panel (tap anywhere to skip; the win waits for Continue, and
 * scrolls when both teams don't fit); `caption` is one line in the turn banner, so the stage
 * stays visible. Both take focus on Skip and hand it back when the moment ends.
 */
export function MomentPoster({ moment, game, tier, roster, onDone }: MomentPosterProps) {
  const skipRef = useRef<HTMLButtonElement>(null);
  const at = moment.at;
  const caption = MOMENT_STAGE[moment.kind].cover === 'caption';
  // The win stays until someone continues, so a stray tap must not end it.
  const lasting = MOMENT_MS[moment.kind] === null;

  useEffect(() => {
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const skip = skipRef.current;
    // Browsers ring a scripted focus that no tap preceded; ring it only for keyboard users.
    skip?.toggleAttribute('data-quiet', !back?.matches(':focus-visible'));
    skip?.focus({ preventScroll: true });
    return () => back?.focus({ preventScroll: true });
  }, [at]);

  const skip = (
    <button
      type="button"
      ref={skipRef}
      onClick={onDone}
      onKeyDown={(e) => e.currentTarget.removeAttribute('data-quiet')}
      className={cn(
        'shrink-0 rounded-pill text-sm text-paper-muted hover:text-paper',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 data-quiet:focus-visible:outline-none',
        caption
          ? 'relative h-7 px-2.5 font-display text-xs font-bold tracking-wider uppercase before:absolute before:inset-x-0 before:-inset-y-2'
          : cn(
              'min-h-11 shrink-0 border px-6',
              lasting ? 'border-brass text-paper' : 'border-brass/40',
            ),
      )}
    >
      {lasting ? 'Continue' : 'Skip'}
    </button>
  );

  if (caption) {
    return (
      <div className="flex min-w-0 items-center justify-center gap-2">
        <p
          className={cn(
            'min-w-0 truncate font-display leading-tight font-bold tracking-[0.08em] uppercase foil',
            LINE[tier],
          )}
        >
          {lineFor(moment, game)}
        </p>
        {skip}
      </div>
    );
  }

  return (
    <div
      onClick={lasting ? undefined : onDone}
      className={cn(
        '@container fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 p-4 pt-safe pb-safe @3xl:gap-6 @3xl:p-6',
        'bg-ink-950/95 text-paper transition-opacity duration-200 starting:opacity-0',
      )}
    >
      <div
        className={cn(
          'flex min-h-0 w-full flex-col items-center gap-6',
          lasting && 'overflow-y-auto overscroll-contain py-2',
        )}
      >
        <MomentBody moment={moment} game={game} roster={roster} />
      </div>
      {skip}
    </div>
  );
}
