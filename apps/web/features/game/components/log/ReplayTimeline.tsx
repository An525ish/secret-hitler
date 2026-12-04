'use client';

import type { PlayerView } from '@secret-hitler/core';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { WIN_REASON } from '../../utils/view';
import { LogList } from './LogList';

/**
 * End-of-game front page: a party-coloured masthead, why it ended, then the full replay.
 * Roles are already face-up on the table. The winner headline is the sheet title above.
 */
export function ReplayTimeline({ game }: { game: PlayerView }) {
  const meta = game.winner ? ROLE_META[game.winner] : null;
  const Icon = meta?.icon;

  return (
    <article className="surface-paper overflow-hidden rounded-sm text-left font-typewriter">
      <header
        className={cn(
          'flex items-center justify-between gap-2 px-3 py-1.5 text-paper',
          meta?.surface ?? 'surface-back',
        )}
      >
        <span className="flex min-w-0 items-center gap-2 font-display text-lg font-black tracking-[0.2em] uppercase">
          {Icon && <Icon aria-hidden className="size-5 shrink-0" strokeWidth={2} />}
          <span className="truncate">The Table Tribune</span>
        </span>
        <span className="shrink-0 text-xs tracking-widest uppercase">Final edition</span>
      </header>
      {game.winReason && (
        <p className="border-b-4 border-double border-ink-950/30 px-3 py-2 text-base leading-snug">
          {WIN_REASON[game.winReason]}
        </p>
      )}
      <div className="flex flex-col gap-1 p-3 pt-2">
        <h3 className="font-display text-sm font-black tracking-[0.2em] uppercase">Replay</h3>
        <LogList game={game} label="Game replay" bare className="max-h-20 @5xl:max-h-52" />
      </div>
    </article>
  );
}
