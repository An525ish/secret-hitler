import type { PlayerId, PlayerView } from '@secret-hitler/core';

/**
 * Where a face-down card rests. `deck` cards fan out by `slot`, lifted just off the draw pile
 * toward `id` (the President peeking). A `discard` card came off the bench of `from`.
 */
export type CardSpot =
  { kind: 'deck'; id: PlayerId; slot: number } | { kind: 'discard'; from: PlayerId };

/** A card back on the table. No policy field, so no face can ever be drawn from one. */
export type TableCard = { key: string; spot: CardSpot };

/**
 * The sealed dispatch box holding a legislative hand, in front of the bench of `id`, with how
 * many cards are inside (public: 3, then 2). Never opened on the table.
 */
export type DispatchBox = { key: string; id: PlayerId; cards: number };

const SLOTS = [0, 1, 2];

/** Passed elections so far. Each opens a legislative session whose box and cards get fresh keys. */
const sessionOf = (game: PlayerView) =>
  game.log.filter((e) => e.type === 'election' && e.passed).length;

/** The dispatch box for this view: with the President, then the Chancellor, gone once enacted. */
export function dispatchBox(game: PlayerView): DispatchBox | null {
  const key = `s${sessionOf(game)}-box`;
  switch (game.phase) {
    case 'legislativePresident':
      return game.presidentId ? { key, id: game.presidentId, cards: 3 } : null;
    case 'legislativeChancellor':
    case 'vetoPending':
      return game.chancellorId ? { key, id: game.chancellorId, cards: 2 } : null;
    default:
      return null;
  }
}

/**
 * Loose card backs for this view, from the phase alone: the same on every seat and the table.
 * The hand travels in the dispatch box; only the President's discard and the peek lie loose.
 */
export function tableCards(game: PlayerView): TableCard[] {
  const { presidentId } = game;
  switch (game.phase) {
    case 'legislativeChancellor':
    case 'vetoPending':
      if (!presidentId) return [];
      return [{ key: `s${sessionOf(game)}-c0`, spot: { kind: 'discard', from: presidentId } }];
    case 'executive':
      if (game.power !== 'peek' || !presidentId) return [];
      return SLOTS.map((slot) => ({
        key: `p${game.log.length}-c${slot}`,
        spot: { kind: 'deck', id: presidentId, slot },
      }));
    case 'legislativePresident':
    case 'nominating':
    case 'voting':
    case 'gameOver':
      return [];
    default: {
      const unreachable: never = game.phase;
      return unreachable;
    }
  }
}
