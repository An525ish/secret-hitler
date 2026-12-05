import { useId, type ReactNode } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import type { Tier } from '../../utils/camera';
import { waitingLine } from '../../utils/primary';
import { headline } from '../../utils/view';
import { LogTicker } from './LogTicker';

type Props = {
  tier: Tier;
  game: PlayerView;
  /** Seats only: the guest's game-over line names the host. */
  hostId?: PlayerId;
  /** Seats only: the `PrimaryAction`. Its row keeps its height when this renders nothing. */
  primary?: ReactNode;
  /** A caption moment (D2) drawn in place of the caption. The headline stays for screen readers. */
  moment?: ReactNode;
  /** Table only: beside the log line (the Last vote summary). */
  aside?: ReactNode;
};

const DEAD_LINE = 'You are dead. Stay quiet about your role.';

/** Caption, then the commit row (56 px, the HoldButton's height), then the 44 px log row. */
const LAYOUT: Record<Tier, string> = {
  compact:
    "grid-rows-[minmax(0,1fr)_3.5rem_2.75rem] px-3 pt-1 [grid-template-areas:'caption'_'primary'_'log']",
  medium:
    "grid-rows-[minmax(0,1fr)_3.5rem_2.75rem] px-6 pt-2 [grid-template-areas:'caption'_'primary'_'log']",
  wide: "grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_18rem] items-center gap-6 px-6 [grid-template-areas:'log_caption_primary']",
  table:
    "grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)] items-center gap-x-8 px-[3cqw] pt-[1.5cqh] [grid-template-areas:'caption_caption'_'log_aside']",
};

/** Two lines fit at every tier; at 320 px that needs 15 px type beside the 56 px commit row. */
const CAPTION: Record<Tier, string> = {
  compact: 'text-[0.9375rem] @[22.5rem]:text-lg',
  medium: 'text-xl',
  wide: 'text-2xl',
  table: 'text-[clamp(2rem,4.2cqh,3.5rem)]',
};

/**
 * The lower letterbox bar: what is happening (`headline()` only, the live region), the one
 * commit, and the newest log line. On the table the caption is the page's `h1` and there is
 * no commit row.
 */
export function BottomBar({ tier, game, hostId, primary, moment, aside }: Props) {
  const captionId = useId();
  const Heading = tier === 'table' ? 'h1' : 'h2';
  const viewer = game.players.find((p) => p.id === game.viewerId);
  const dead = viewer?.alive === false && game.phase !== 'gameOver';
  // Dead players and guests at game over never get a commit, so their line takes its row.
  const waiting = hostId === undefined ? null : waitingLine({ game, hostId });
  const note = waiting ?? (dead ? DEAD_LINE : null);

  return (
    <section
      aria-labelledby={captionId}
      data-caption
      className={cn('relative grid h-full min-h-0 text-paper', LAYOUT[tier])}
    >
      <div className="flex min-h-0 min-w-0 flex-col justify-center text-center [grid-area:caption]">
        <Heading
          id={captionId}
          aria-live="polite"
          className={cn(
            'line-clamp-2 font-display leading-none font-bold tracking-wide text-balance uppercase',
            CAPTION[tier],
            Boolean(moment) && 'sr-only',
          )}
        >
          {headline(game, game.viewerId)}
        </Heading>
        {moment}
      </div>
      {tier !== 'table' && (
        <div className="flex min-w-0 items-center [grid-area:primary]">
          {note ? <p className="w-full text-center text-sm text-paper-muted">{note}</p> : primary}
        </div>
      )}
      <div className="flex min-w-0 items-center [grid-area:log]">
        <LogTicker game={game} tier={tier} />
      </div>
      {tier === 'table' && aside && (
        <div className="min-w-0 justify-self-end [grid-area:aside]">{aside}</div>
      )}
    </section>
  );
}
