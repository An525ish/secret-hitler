'use client';

import { useEffect, useRef } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { MOMENT_STAGE, type Moment, type MomentPosterProps } from '../../utils/moments';
import { nameOf } from '../../utils/view';
import { MomentBody } from './MomentBody';

/** The bottom bar's caption sizes, so a caption moment reads like the caption it replaces. */
const LINE: Record<Tier, string> = {
  compact: 'text-[0.9375rem] @[22.5rem]:text-lg',
  medium: 'text-xl',
  wide: 'text-2xl',
  table: 'text-[clamp(2rem,4.2cqh,3.5rem)]',
};

/** One line per beat, for the caption row. Public log facts only. */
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
 * overlay (tap anywhere to skip); `caption` is one line in the bottom bar's caption row, so the
 * stage stays visible. Both take focus on Skip and hand it back when the moment ends.
 */
export function MomentPoster({ moment, game, tier, onDone }: MomentPosterProps) {
  const skipRef = useRef<HTMLButtonElement>(null);
  const at = moment.at;
  const caption = MOMENT_STAGE[moment.kind].cover === 'caption';

  useEffect(() => {
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    skipRef.current?.focus({ preventScroll: true });
    return () => back?.focus({ preventScroll: true });
  }, [at]);

  const skip = (
    <button
      type="button"
      ref={skipRef}
      onClick={onDone}
      className={cn(
        'min-h-11 shrink-0 rounded-pill text-sm text-paper-muted hover:text-paper',
        caption ? '-my-2 px-3' : 'px-5',
      )}
    >
      Skip
    </button>
  );

  if (caption) {
    return (
      <div className="flex min-w-0 items-center justify-center gap-2">
        <p
          aria-live="polite"
          className={cn(
            'min-w-0 truncate font-display leading-none font-bold tracking-wide uppercase',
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
      onClick={onDone}
      className={cn(
        '@container fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 p-6 pt-safe pb-safe',
        'bg-ink-950/90 text-paper transition-opacity duration-200 starting:opacity-0',
      )}
    >
      <div aria-live="polite" className="flex w-full flex-col items-center gap-6">
        <MomentBody moment={moment} game={game} />
      </div>
      {skip}
    </div>
  );
}
