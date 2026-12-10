'use client';

import { useState } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { LacquerBackDefs } from '@/shared/components/art';
import type { Orientation, Point } from '../../utils/seats';
import { both, cardPoint, fanStep, spotlightPoint } from '../../utils/stagePoints';
import { tableCards, type TableCard } from '../../utils/tableCards';
import { spotlightIds } from '../../utils/view';
import { ChamberFloor } from './ChamberFloor';
import { Rostrum } from './Rostrum';
import { CardBack, pointVars } from './TableObjects';

type Props = {
  game: PlayerView;
  /** Seat points per orientation, from `seatMap`; the stage's container orientation picks one. */
  seats: Record<Orientation, ReadonlyMap<PlayerId, Point>>;
  /** Unused: the viewer's pick now shows as a ghost sign on its bench (`SeatLayer`). */
  selected?: PlayerId | null;
  /** Opens the boards sheet: the rostrum (lamp, tracker, deck and discard) is its one trigger. */
  onBoards?: (() => void) | undefined;
  /** The camera fades the rostrum out of shot, from `Framing.rostrumCut`. */
  rostrumCut?: boolean | undefined;
};

/** Tilt (degrees) between neighbours in a fan of cards. */
const FAN_TILT = 8;

/** `items` for this view, plus the ones that just left, kept until they fade where they lay. */
function useLeaving<T extends { key: string }>(items: T[]) {
  const sig = JSON.stringify(items);
  const [shown, setShown] = useState({ sig, items });
  const [leaving, setLeaving] = useState<T[]>([]);
  if (shown.sig !== sig) {
    setShown({ sig, items });
    const keys = new Set(items.map((i) => i.key));
    const gone = shown.items.filter((i) => !keys.has(i.key));
    setLeaving((list) => [...list.filter((i) => !keys.has(i.key)), ...gone]);
  }
  const remove = (key: string) => setLeaving((list) => list.filter((i) => i.key !== key));
  return { leaving, remove };
}

/**
 * The chamber floor and what stands on it, positioned in stage percent for both orientations:
 * the rostrum with its deck and discard, the spotlights, and loose card backs crossing
 * the floor (the peek lifted toward the President, discards going to the pile). Desk props live
 * on the benches. Card backs and public counts only. Cards travel only for what happens after
 * mount; a mid-game load just shows them.
 */
export function World({ game, seats, onBoards, rostrumCut = false }: Props) {
  const cards = tableCards(game);
  const leftCards = useLeaving(cards);
  const [mounted] = useState({ at: game.log.length, phase: game.phase });
  const live = game.log.length > mounted.at || game.phase !== mounted.phase;

  const cardVars = (card: TableCard, all: readonly TableCard[]) => {
    const step = fanStep(card, all);
    const portrait = cardPoint(card.spot, step, seats.portrait, 'portrait');
    const landscape = cardPoint(card.spot, step, seats.landscape, 'landscape');
    if (!portrait || !landscape) return null;
    return {
      ...pointVars({ portrait: portrait.at, landscape: landscape.at }),
      ...(live ? pointVars({ portrait: portrait.from, landscape: landscape.from }, 'from-') : null),
      rotate: `${step * FAN_TILT}deg`,
    };
  };
  const backs = [
    ...cards.map((card) => ({ card, at: cardVars(card, cards), fading: false })),
    ...leftCards.leaving.map((card) => ({
      card,
      at: cardVars(card, leftCards.leaving),
      fading: true,
    })),
  ];

  return (
    <div className="absolute inset-0">
      <LacquerBackDefs />
      <ChamberFloor />
      {spotlightIds(game).map((id, i) => {
        const at = both((o) => {
          const seat = seats[o].get(id);
          return seat && spotlightPoint(seat, o);
        });
        if (!at) return null;
        // Keyed by place, not player, so the light travels to the next actor.
        return (
          <div
            key={i}
            aria-hidden
            style={pointVars(at)}
            className="spotlight on-table pointer-events-none size-[40cqmin] starting:opacity-0"
          />
        );
      })}
      <Rostrum game={game} onBoards={onBoards} cut={rostrumCut} />
      {backs.map(({ card, at, fading }) => {
        if (!at) return null;
        return (
          <CardBack
            key={card.key}
            at={at}
            leaving={fading}
            onGone={() => leftCards.remove(card.key)}
          />
        );
      })}
    </div>
  );
}
