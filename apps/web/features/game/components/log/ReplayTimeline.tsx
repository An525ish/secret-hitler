'use client';

import type { PlayerView } from '@secret-hitler/core';
import { LogList } from './LogList';

/** End-of-game scrollable replay. Roles are already face-up on the player grid. */
export function ReplayTimeline({ game }: { game: PlayerView }) {
  return (
    <div className="flex flex-col gap-2 text-left">
      <h3 className="font-display text-lg font-bold tracking-wide uppercase text-paper">Replay</h3>
      <LogList game={game} label="Game replay" className="max-h-48" />
    </div>
  );
}
