import { Mail } from 'lucide-react';
import type { PlayerView } from '@secret-hitler/core';
import { CHAOS_AT } from '@secret-hitler/core';
import { Track } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { SoundToggle } from '@/features/identity';
import type { Tier } from '../../utils/camera';
import { BoardStrip, TrackerDots } from './BoardStrip';
import { pileCounts } from './BoardsPanel';
import { GameMenu, ICON_BUTTON } from './GameMenu';

type Props = { tier: Tier; game: PlayerView; code: string } & (
  | { surface: 'seat'; isHost: boolean; onRole: () => void }
  /** The TV is read-only: no role, no menu, no board toggle. */
  | { surface: 'table' }
);

/**
 * Printed board widths that make each slot `--slot-h` tall: slots at 5:7, 6 px gaps, and 18 px
 * of `Track` padding and border. Capped at the column, so a board shrinks but the bar never grows.
 */
const BOARD_W = {
  liberal: 'w-[calc(var(--slot-h)_*_25_/_7_+_2.625rem)]',
  fascist: 'w-[calc(var(--slot-h)_*_30_/_7_+_3rem)]',
};

const PRINTED = {
  wide: 'grid-cols-[minmax(0,1fr)_18rem_minmax(0,1fr)] gap-x-6 gap-y-1 px-6 py-2 [--slot-h:4rem]',
  table:
    'grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)] gap-x-[2cqw] gap-y-[1cqh] px-[3cqw] py-[1.5cqh] [--slot-h:9cqh]',
};

/**
 * The upper letterbox bar. Phones and tablets get the pip strip, Role and Menu. Desktop and the
 * TV get both printed boards around a centre column: the room code and the election tracker,
 * plus Role and Menu on a seat, or the piles and Sound on the TV.
 */
export function TopBar(props: Props) {
  const { tier, game, code } = props;
  const { board } = game;
  const seat = props.surface === 'seat' ? props : null;
  const role = seat && (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label="Your role"
      onClick={seat.onRole}
      className={cn(ICON_BUTTON, 'text-brass hover:text-brass-strong')}
    >
      <Mail aria-hidden className="size-5" />
    </button>
  );
  const menu = seat && <GameMenu code={code} canEnd={seat.isHost && game.phase !== 'gameOver'} />;

  if (tier === 'compact' || tier === 'medium') {
    return (
      <div className="relative flex h-full items-center gap-1 px-2 @[40rem]:gap-2 @[40rem]:px-4">
        <BoardStrip board={board} tier={tier} />
        {role}
        {menu}
      </div>
    );
  }

  const table = tier === 'table';
  return (
    <div className={cn('grid h-full grid-rows-[auto_auto] content-center', PRINTED[tier])}>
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
          <p
            className={cn(
              'flex items-center gap-2 text-paper-muted',
              table ? 'text-[2.2cqh]' : 'text-badge',
            )}
          >
            <span>Election tracker</span>
            <TrackerDots
              count={board.electionTracker}
              dot={table ? 'size-[2.4cqh] border-2' : 'size-3 border-2'}
              className={table ? 'gap-[0.8cqh]' : 'gap-1.5'}
            />
            <span className="sr-only">
              {board.electionTracker} of {CHAOS_AT}
            </span>
          </p>
          {table && <p className="text-[2.2cqh] text-paper-muted">{pileCounts(board)}</p>}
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
        <p
          className={cn(
            'font-display leading-none font-bold tracking-[0.3em] text-brass',
            table ? 'text-[4cqh]' : 'text-[1.75rem]',
          )}
        >
          <span className="sr-only">Room </span>
          {code}
        </p>
        {menu}
        {table && <SoundToggle />}
      </div>
    </div>
  );
}
