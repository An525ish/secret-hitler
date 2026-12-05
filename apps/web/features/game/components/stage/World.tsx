'use client';

import { useState, type CSSProperties } from 'react';
import type { Office, PlayerId, PlayerView, Vote } from '@secret-hitler/core';
import { Lamp } from '@/shared/components/art';
import { PILES, TABLE_RECT, toward, type Orientation, type Point } from '../../utils/seats';
import { tableCards, type CardSpot, type TableCard } from '../../utils/tableCards';
import { lastVotes, spotlightIds } from '../../utils/view';
import { Ballot, CardBack, Pile, Placard, pointVars } from './TableObjects';

type Props = {
  game: PlayerView;
  /** Seat points per orientation, from `seatMap`; the stage's container orientation picks one. */
  seats: Record<Orientation, ReadonlyMap<PlayerId, Point>>;
  /** The viewer's pick on the stage (nominee or power target), for the ghost placard. */
  selected?: PlayerId | null;
};

/** How far each object sits from its seat toward the table centre. */
const DEPTH = { spotlight: 0.2, ballot: 0.24, card: 0.32, placard: 0.45 } as const;
/** Peek cards lift this far off the deck toward the President. */
const LIFT = 0.18;
/** Sideways gap (stage percent) and tilt (degrees) between neighbours in a fan of cards. */
const FAN_GAP = 4;
const FAN_TILT = 8;

const pileAt = (key: 'deck' | 'discard' | 'lamp') => ({
  portrait: PILES.portrait[key],
  landscape: PILES.landscape[key],
});
const LAMP = pointVars(pileAt('lamp'));
const DECK = pointVars(pileAt('deck'));
const DISCARD = pointVars(pileAt('discard'));
const FROM_DECK = pointVars(pileAt('deck'), 'from-');

/** `table-wood` insets as CSS `inset` values, straight from `TABLE_RECT`. */
const rectOf = ({ x, y }: (typeof TABLE_RECT)[Orientation]) =>
  `${y[0]}% ${100 - x[1]}% ${100 - y[1]}% ${x[0]}%`;
const RECT = {
  '--rect-p': rectOf(TABLE_RECT.portrait),
  '--rect-l': rectOf(TABLE_RECT.landscape),
} as CSSProperties;

/** One point per orientation, or null when either is missing (a seat not in the map). */
function both(at: (o: Orientation) => Point | null | undefined): Record<Orientation, Point> | null {
  const portrait = at('portrait');
  const landscape = at('landscape');
  return portrait && landscape ? { portrait, landscape } : null;
}

const lerp = (p: Point, q: Point, t: number): Point => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});

/** `at` moved `step` fan gaps sideways, across the line from `a` to `b`. */
function sideways(at: Point, a: Point, b: Point, step: number): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: at.x - (dy / len) * step * FAN_GAP, y: at.y + (dx / len) * step * FAN_GAP };
}

/** Where a card back rests in one orientation. `step` is its place in the fan, 0 the middle. */
function cardPoint(
  spot: CardSpot,
  step: number,
  seats: ReadonlyMap<PlayerId, Point>,
  o: Orientation,
): Point | null {
  const { deck, discard, lamp } = PILES[o];
  if (spot.kind === 'discard') return discard;
  const seat = seats.get(spot.id);
  if (!seat) return null;
  if (spot.kind === 'deck') return sideways(lerp(deck, seat, LIFT), deck, seat, step);
  return sideways(toward(seat, DEPTH.card), seat, lamp, step);
}

/** A card's place in the fan of the cards sharing its spot: 0 is the middle. */
function fanStep(card: TableCard, all: readonly TableCard[]): number {
  if (card.spot.kind === 'discard') return 0;
  const count = all.filter((c) => c.spot.kind === card.spot.kind).length;
  return card.spot.slot - (count - 1) / 2;
}

/** Ballots in front of seats: backs while the table votes, faces after it, none at game over. */
function ballotsOf(game: PlayerView): { id: PlayerId; vote: Vote | null }[] {
  if (game.phase === 'voting') {
    return game.players.filter((p) => p.hasVoted).map((p) => ({ id: p.id, vote: null }));
  }
  const votes = game.phase === 'gameOver' ? null : lastVotes(game);
  return game.players.flatMap((p) => {
    const vote = votes?.[p.id];
    return vote ? [{ id: p.id, vote }] : [];
  });
}

/** The office a local pick would take: Chancellor (nominating) or President (special election). */
function ghostOffice(game: PlayerView): Office | null {
  if (game.phase === 'nominating') return 'chancellor';
  return game.phase === 'executive' && game.power === 'specialElection' ? 'president' : null;
}

/** Card backs for this view, plus the ones that just left, kept until they fade where they lie. */
function useTableCards(game: PlayerView) {
  const cards = tableCards(game);
  const [shown, setShown] = useState(game);
  const [leaving, setLeaving] = useState<TableCard[]>([]);
  if (shown !== game) {
    setShown(game);
    const keys = new Set(cards.map((c) => c.key));
    const gone = tableCards(shown).filter((c) => !keys.has(c.key));
    setLeaving((list) => [...list.filter((c) => !keys.has(c.key)), ...gone]);
  }
  const remove = (key: string) => setLeaving((list) => list.filter((c) => c.key !== key));
  return { cards, leaving, remove };
}

/**
 * The objects on the table, positioned in stage percent for both orientations. Transparent:
 * the stage paints the room. Shows card backs and public info only.
 */
export function World({ game, seats, selected = null }: Props) {
  const { cards, leaving, remove } = useTableCards(game);
  const [mountedAt] = useState(game.log.length);
  const flip = game.log.findLastIndex((e) => e.type === 'election') >= mountedAt;

  const seatVars = (id: PlayerId | null, depth: number) => {
    if (id === null) return null;
    const at = both((o) => {
      const seat = seats[o].get(id);
      return seat && toward(seat, depth);
    });
    return at && pointVars(at);
  };
  const cardVars = (card: TableCard, all: readonly TableCard[]) => {
    const step = fanStep(card, all);
    const at = both((o) => cardPoint(card.spot, step, seats[o], o));
    return at && { ...pointVars(at), ...FROM_DECK, rotate: `${step * FAN_TILT}deg` };
  };

  const president = seatVars(game.presidentId, DEPTH.placard);
  const chancellor = seatVars(game.chancellorId, DEPTH.placard);
  const ghost = ghostOffice(game);
  const ghostAt = ghost && seatVars(selected, DEPTH.placard);
  const backs = [
    ...cards.map((card) => ({ card, at: cardVars(card, cards), fading: false })),
    ...leaving.map((card) => ({ card, at: cardVars(card, leaving), fading: true })),
  ];

  return (
    <div className="absolute inset-0">
      <div aria-hidden style={LAMP} className="table-pool seat-at size-[80cqmax]" />
      <div aria-hidden style={RECT} className="table-wood" />
      {spotlightIds(game).map((id, i) => {
        const at = seatVars(id, DEPTH.spotlight);
        if (!at) return null;
        // Keyed by place, not player, so the light travels to the next actor.
        return (
          <div
            key={i}
            aria-hidden
            style={at}
            className="spotlight on-table pointer-events-none size-[40cqmin] starting:opacity-0"
          />
        );
      })}
      <div aria-hidden style={LAMP} className="seat-at w-[22cqmin]">
        <Lamp className="block w-full" />
      </div>
      <Pile label="Deck" count={game.board.drawCount} at={DECK} />
      <Pile label="Discard" count={game.board.discardCount} at={DISCARD} />
      {ballotsOf(game).map(({ id, vote }) => {
        const at = seatVars(id, DEPTH.ballot);
        return at && <Ballot key={id} at={at} vote={vote} flip={flip} />;
      })}
      {backs.map(({ card, at, fading }) => {
        if (!at) return null;
        return <CardBack key={card.key} at={at} leaving={fading} onGone={() => remove(card.key)} />;
      })}
      {president && <Placard office="president" at={president} />}
      {chancellor && <Placard office="chancellor" at={chancellor} />}
      {ghost && ghostAt && <Placard office={ghost} at={ghostAt} ghost />}
    </div>
  );
}
