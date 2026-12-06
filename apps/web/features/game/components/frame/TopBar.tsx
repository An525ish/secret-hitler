import { Mail } from 'lucide-react';
import type { PlayerView } from '@secret-hitler/core';
import { CHAOS_AT } from '@secret-hitler/core';
import { Track } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { SoundToggle } from '@/features/identity';
import type { Tier } from '../../utils/camera';
import { BoardStrip, TrackerDots } from './BoardStrip';
import { GameMenu, ICON_BUTTON } from './GameMenu';

type Props = { tier: Tier; game: PlayerView; code: string; isHost: boolean; onRole: () => void };

/**
 * Printed board widths that make each slot `--slot-h` tall: slots at 5:7, 6 px gaps, and 18 px
 * of `Track` padding and border. Capped at the column, so a board shrinks but the bar never grows.
 */
const BOARD_W = {
  liberal: 'w-[calc(var(--slot-h)_*_25_/_7_+_2.625rem)]',
  fascist: 'w-[calc(var(--slot-h)_*_30_/_7_+_3rem)]',
};

const PRINTED =
  'grid-cols-[minmax(0,1fr)_18rem_minmax(0,1fr)] gap-x-6 gap-y-1 px-6 py-2 [--slot-h:4rem]';

/**
 * The upper letterbox bar. Phones and tablets get the pip strip, Role, Sound and Menu. Desktop gets
 * both printed boards around a centre column: the room code and the election tracker, plus Role,
 * Sound and Menu.
 */
export function TopBar({ tier, game, code, isHost, onRole }: Props) {
  const { board } = game;
  const role = (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label="Your role"
      onClick={onRole}
      className={cn(ICON_BUTTON, 'text-brass hover:text-brass-strong')}
    >
      <Mail aria-hidden className="size-5" />
    </button>
  );
  const menu = <GameMenu code={code} canEnd={isHost && game.phase !== 'gameOver'} />;

  if (tier === 'compact' || tier === 'medium') {
    return (
      <div className="relative flex h-full items-center gap-1 px-2 @[40rem]:gap-2 @[40rem]:px-4">
        <BoardStrip board={board} tier={tier} />
        {role}
        <SoundToggle />
        {menu}
      </div>
    );
  }

  return (
    <div className={cn('grid h-full grid-rows-[auto_auto] content-center', PRINTED)}>
      {/* A subgrid, so the tracker joins the centre column while the room code stays outside. */}
      <section
        aria-label="Board"
        className="col-span-3 col-start-1 row-span-2 row-start-1 grid grid-cols-subgrid grid-rows-subgrid items-center"
      >
        <Track
          party="liberal"
          enacted={board.liberal}
          className={cn(
            'col-start-1 row-span-2 row-start-1 max-w-full justify-self-end',
            BOARD_W.liberal,
          )}
        />
        <div className="col-start-2 row-start-2 flex flex-col items-center gap-[0.5em]">
          <p className="flex items-center gap-2 text-badge text-paper-muted">
            <span>Election tracker</span>
            <TrackerDots count={board.electionTracker} dot="size-3 border-2" className="gap-1.5" />
            <span className="sr-only">
              {board.electionTracker} of {CHAOS_AT}
            </span>
          </p>
        </div>
        <Track
          party="fascist"
          enacted={board.fascist}
          powers={board.powers}
          vetoUnlocked={board.vetoUnlocked}
          className={cn(
            'col-start-3 row-span-2 row-start-1 max-w-full justify-self-start',
            BOARD_W.fascist,
          )}
        />
      </section>
      <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-center gap-2">
        {role}
        <p className="font-display leading-none font-bold tracking-[0.3em] text-[1.75rem] text-brass">
          <span className="sr-only">Room </span>
          {code}
        </p>
        <SoundToggle />
        {menu}
      </div>
    </div>
  );
}
