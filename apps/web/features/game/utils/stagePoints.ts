import type { PlayerId } from '@secret-hitler/core';
import type { CardSpot, TableCard } from './tableCards.ts';
import { PILES, toward, type Orientation, type Point } from './seats.ts';

/**
 * How far the spotlight sits from its bench toward the floor's centre: just in front of the
 * desk, less on wide stages where benches are further apart on screen. Everything else a bench
 * shows (signs, ballots, the dispatch box, the dossier) sits on its own desk.
 */
const SPOTLIGHT: Record<Orientation, number> = { portrait: 0.1, landscape: 0.08 };

/** Peek cards lift this far off the deck toward the President. */
const LIFT = 0.18;
/** Sideways gap (stage percent) between neighbours in a fan of cards. */
const FAN_GAP = 4;

/** Where the spotlight falls in front of a bench at `seat`. */
export function spotlightPoint(seat: Point, o: Orientation): Point {
  return toward(seat, SPOTLIGHT[o]);
}

/** One point per orientation, or null when either is missing (a seat not in the map). */
export function both(
  at: (o: Orientation) => Point | null | undefined,
): Record<Orientation, Point> | null {
  const portrait = at('portrait');
  const landscape = at('landscape');
  return portrait && landscape ? { portrait, landscape } : null;
}

/** `from` minus `to` per orientation: how far an object travels to arrive at `to`. */
export function offset(
  from: Record<Orientation, Point>,
  to: Record<Orientation, Point>,
): Record<Orientation, Point> {
  const minus = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
  return {
    portrait: minus(from.portrait, to.portrait),
    landscape: minus(from.landscape, to.landscape),
  };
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

/** A card's place in the fan of the cards sharing its spot: 0 is the middle. */
export function fanStep(card: TableCard, all: readonly TableCard[]): number {
  if (card.spot.kind === 'discard') return 0;
  const count = all.filter((c) => c.spot.kind === 'deck').length;
  return card.spot.slot - (count - 1) / 2;
}

/**
 * Where a card back rests in one orientation: in the discard tray, or lifted off the deck toward
 * the President in a fan. `step` is its place in the fan. `from` is where it enters from: the
 * desk of the bench a discard came off, else the deck.
 */
export function cardPoint(
  spot: CardSpot,
  step: number,
  seats: ReadonlyMap<PlayerId, Point>,
  o: Orientation,
): { at: Point; from: Point } | null {
  const { deck, discard } = PILES[o];
  const seat = seats.get(spot.kind === 'discard' ? spot.from : spot.id);
  if (!seat) return null;
  if (spot.kind === 'discard') return { at: discard, from: seat };
  return { at: sideways(lerp(deck, seat, LIFT), deck, seat, step), from: deck };
}
