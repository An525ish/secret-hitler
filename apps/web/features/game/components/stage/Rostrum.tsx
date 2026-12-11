import { useId, type CSSProperties } from 'react';
import { Zap } from 'lucide-react';
import {
  CHAOS_AT,
  FASCIST_POLICIES_TO_WIN,
  LIBERAL_POLICIES_TO_WIN,
  type PlayerView,
} from '@secret-hitler/core';
import { LacquerBack, Lamp } from '@/shared/components/art';
import { useSettled, useTicks } from '@/shared/hooks/useSettled';
import { cn } from '@/shared/utils/cn';
import { stampsIn } from '@/shared/utils/settled';
import { ROSTRUM } from '../../utils/seats';
import { pointVars, rectVars } from './TableObjects';

const LAMP = pointVars({ portrait: ROSTRUM.portrait.lamp, landscape: ROSTRUM.landscape.lamp });

const HIT = rectVars({ portrait: ROSTRUM.portrait.bounds, landscape: ROSTRUM.landscape.bounds });

/** A pile standing on the rostrum desk, its foot on the desk top, either side of the lamp. */
const PILE =
  'absolute top-[12.4cqmin] flex -translate-x-1/2 -translate-y-full flex-col items-center';

/** The most discards drawn loose on the desk; the rest are under them. */
const LOOSE_SHOWN = 4;
const LOOSE_LAY = [
  '-rotate-6 -translate-x-[0.6cqmin]',
  'rotate-4 translate-x-[0.7cqmin] -translate-y-[0.3cqmin]',
  '-rotate-2 -translate-y-[0.6cqmin]',
  'rotate-9 translate-x-[0.3cqmin] -translate-y-[0.9cqmin]',
];

/** The engraved brass plaque on the desk front under a pile. Its number ticks in on a change. */
function PilePlaque({ count, label }: { count: number; label: string }) {
  const ticks = useTicks(count);
  return (
    <span className="absolute top-[calc(100%+1.6cqmin)] left-1/2 -translate-x-1/2 foil-surface pile-plaque">
      <span key={ticks} data-still={ticks === 0 ? '' : undefined} className="pile-count">
        {count}
      </span>
      <span className="text-[1.2cqmin] font-semibold tracking-[0.2em]">{label}</span>
    </span>
  );
}

const cards = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`;

/**
 * The election tracker on the rostrum's front: three lamps lit amber in turn, the last rimmed red
 * and marked for chaos. A lamp flares only when it lights on screen.
 */
function TrackerLamps({ count }: { count: number }) {
  const settled = useSettled(count);
  return (
    <span className="flex items-center gap-[1.6cqmin] rounded-pill border border-brass/30 bg-ink-950 px-[1.4cqmin] py-[0.7cqmin]">
      {Array.from({ length: CHAOS_AT }, (_, i) => {
        const chaos = i === CHAOS_AT - 1;
        return (
          <span key={i} className={cn('size-[2.8cqmin] tracker-lamp', chaos && 'tracker-chaos')}>
            {i < count ? (
              <span
                data-still={stampsIn(i, settled, count) ? undefined : ''}
                className="tracker-glow"
              />
            ) : (
              chaos && <Zap className="size-[2cqmin] text-fascist" />
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The far end of the chamber as one piece of furniture, in the horseshoe's open end: the
 * speaker's jade lamp on the rostrum desk with the election tracker on its front, and the deck
 * (as thick as the cards left in it) and the loose discards on the desk either side, each over
 * its engraved count. The policy
 * tracks are the frame's rails. One button over the lot opens the boards sheet; the art itself
 * is hidden. Public counts only. `cut`: faded out of shot, and the rails open the sheet instead.
 */
export function Rostrum({
  game,
  onBoards,
  cut = false,
}: {
  game: PlayerView;
  onBoards?: (() => void) | undefined;
  cut?: boolean;
}) {
  const { liberal, fascist, drawCount, discardCount, electionTracker } = game.board;
  const describedBy = useId();

  return (
    <>
      <div
        aria-hidden
        style={LAMP}
        className={cn(
          'seat-at pointer-events-none flex w-[44cqmin] rostrum-scale flex-col items-center transition-opacity duration-150',
          cut && 'opacity-0',
        )}
      >
        <div className="relative w-[21cqmin]">
          <div className="absolute top-1/2 left-1/2 size-[46cqmin] -translate-1/2 rostrum-glow" />
          <Lamp className="relative block w-full" />
        </div>
        <div className="-mt-[0.7cqmin] h-[1.4cqmin] w-full rounded-t-[0.5cqmin] bg-linear-to-b from-marble/40 to-ink-700 shadow-[inset_0_-0.3cqmin_0_var(--color-brass-strong)]" />
        <div className="grid h-[6cqmin] w-[92%] place-items-center chamber-rostrum [--u:0.35cqmin]">
          <TrackerLamps count={electionTracker} />
        </div>
        <div className={cn(PILE, 'left-[calc(50%-15cqmin)] w-[8cqmin]')}>
          {drawCount > 0 && (
            <>
              <LacquerBack flat className="block h-[4cqmin] w-[7cqmin]" />
              <span
                style={{ '--cards': drawCount } as CSSProperties}
                className="block w-[7cqmin] deck-edge"
              />
            </>
          )}
          <PilePlaque count={drawCount} label="Deck" />
        </div>
        <div className={cn(PILE, 'left-[calc(50%+15cqmin)] w-[9.5cqmin]')}>
          <span className="relative block h-[5cqmin] w-full">
            {LOOSE_LAY.slice(0, Math.min(discardCount, LOOSE_SHOWN)).map((lay, i) => (
              <LacquerBack
                key={i}
                flat
                className={cn('absolute inset-x-0 bottom-0 mx-auto h-[4cqmin] w-[7cqmin]', lay)}
              />
            ))}
          </span>
          <PilePlaque count={discardCount} label="Discard" />
        </div>
      </div>
      {onBoards && !cut && (
        <button
          type="button"
          aria-label="Board and deck"
          aria-describedby={describedBy}
          onClick={onBoards}
          style={HIT}
          className="stage-rect min-h-11 rounded-card"
        >
          <span id={describedBy} className="sr-only">
            {`Liberal ${liberal} of ${LIBERAL_POLICIES_TO_WIN}. Fascist ${fascist} of ${FASCIST_POLICIES_TO_WIN}. Election tracker ${electionTracker} of ${CHAOS_AT}. ${cards(drawCount)} in the deck, ${discardCount} in the discard pile.`}
          </span>
        </button>
      )}
    </>
  );
}
