import type { ReactNode } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { waitingLine } from '../../utils/primary';
import { LogTicker } from './LogTicker';

type Props = {
  tier: Tier;
  game: PlayerView;
  /** The guest's game-over line names the host. */
  hostId?: PlayerId;
  /** The `PrimaryAction`. On medium and wide its row keeps its height when this renders nothing. */
  primary?: ReactNode;
};

const DEAD_LINE = 'You are dead. Stay quiet about your role.';

/**
 * Phones have one 56 px row (the HoldButton's height): the log line, which a commit or a note
 * covers while there is one, beside the log toggle. Medium stacks the commit row over the 44 px
 * log row; wide puts the log on the left and the commit in the middle, on one row.
 */
const LAYOUT: Record<Tier, string> = {
  compact: "grid-rows-[3.5rem] px-4 py-2 [grid-template-areas:'log']",
  medium: "grid-rows-[3.5rem_2.75rem] px-6 pt-3 [grid-template-areas:'primary'_'log']",
  wide: "grid-cols-[minmax(0,1fr)_minmax(0,24rem)_minmax(0,1fr)] items-center gap-6 px-6 [grid-template-areas:'log_primary_.']",
};

/**
 * The bottom of the screen, floating on the floor's fade: the one commit and the newest log line.
 * What is happening is the turn banner's job.
 */
export function CaptionFade({ tier, game, hostId, primary }: Props) {
  const viewer = game.players.find((p) => p.id === game.viewerId);
  const dead = viewer?.alive === false && game.phase !== 'gameOver';
  // Dead players and guests at game over never get a commit, so their line takes its place.
  const waiting = hostId === undefined ? null : waitingLine({ game, hostId });
  const note = waiting ?? (dead ? DEAD_LINE : null);
  const compact = tier === 'compact';
  const commit = note ? (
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
  );

  return (
    <div data-caption className={cn('relative grid h-full min-h-0 text-paper', LAYOUT[tier])}>
      {!compact && <div className="flex min-w-0 items-center [grid-area:primary]">{commit}</div>}
      <div className="flex min-w-0 items-center [grid-area:log]">
        <LogTicker game={game} tier={tier} cover={compact ? commit : undefined} />
      </div>
    </div>
  );
}
