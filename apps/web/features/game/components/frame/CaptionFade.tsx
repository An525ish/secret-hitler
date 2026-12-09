import type { ReactNode } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { waitingLine } from '../../utils/primary';

type Props = {
  tier: Tier;
  game: PlayerView;
  /** The guest's game-over line names the host. */
  hostId?: PlayerId;
  /** The `PrimaryAction`. Its row keeps its height when this renders nothing. */
  primary?: ReactNode;
};

const DEAD_LINE = 'You are dead. Stay quiet about your role.';

/**
 * One 56 px row (the HoldButton's height). Phones run it from the left edge to the log medallion
 * in the right corner (`GameLog`, under the Fascist rail); medium and wide centre it. Medium's
 * caption keeps its 44 px under the row, so the camera box does not change.
 */
const LAYOUT: Record<Tier, string> = {
  compact: 'grid-rows-[3.5rem] py-2 pr-15 pl-4',
  medium: 'grid-cols-[minmax(0,1fr)_minmax(0,24rem)_minmax(0,1fr)] grid-rows-[3.5rem] px-6 pt-3',
  wide: 'grid-cols-[minmax(0,1fr)_minmax(0,24rem)_minmax(0,1fr)] items-center px-6',
};

/**
 * The bottom of the screen, floating on the floor's fade: the one commit, or the dead player's
 * or the guest's line in its place. What is happening is the turn banner's job; what happened
 * is the log's.
 */
export function CaptionFade({ tier, game, hostId, primary }: Props) {
  const viewer = game.players.find((p) => p.id === game.viewerId);
  const dead = viewer?.alive === false && game.phase !== 'gameOver';
  // Dead players and guests at game over never get a commit, so their line takes its place.
  const waiting = hostId === undefined ? null : waitingLine({ game, hostId });
  const note = waiting ?? (dead ? DEAD_LINE : null);
  const compact = tier === 'compact';

  return (
    <div data-caption className={cn('relative grid h-full min-h-0 text-paper', LAYOUT[tier])}>
      <div className={cn('flex min-w-0 items-center', !compact && 'col-start-2')}>
        {note ? (
          <p
            className={cn(
              'w-full text-paper-muted',
              compact ? 'line-clamp-2 text-[0.8125rem]/4.5' : 'text-center text-sm',
            )}
          >
            {note}
          </p>
        ) : (
          primary
        )}
      </div>
    </div>
  );
}
