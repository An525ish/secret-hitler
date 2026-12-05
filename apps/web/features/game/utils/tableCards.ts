import type { PlayerId, PlayerView } from '@secret-hitler/core';

/**
 * Where a face-down card rests. `seat` and `deck` fan out by `slot`; `deck` cards are lifted
 * just off the draw pile toward `id` (the President peeking).
 */
export type CardSpot =
  | { kind: 'deck'; id: PlayerId; slot: number }
  | { kind: 'discard' }
  | { kind: 'seat'; id: PlayerId; slot: number };

/** A card back on the table. No policy field, so no face can ever be drawn from one. */
export type TableCard = { key: string; spot: CardSpot };

const SLOTS = [0, 1, 2];

/** Passed elections so far. Each opens a legislative session whose cards get fresh keys. */
const sessionOf = (game: PlayerView) =>
  game.log.filter((e) => e.type === 'election' && e.passed).length;

const keyed = (prefix: string, spots: CardSpot[]): TableCard[] =>
  spots.map((spot, i) => ({ key: `${prefix}-c${i}`, spot }));

/** Card backs for this view, from the phase alone: the same on every seat and the table. */
export function tableCards(game: PlayerView): TableCard[] {
  const { presidentId, chancellorId } = game;
  switch (game.phase) {
    case 'legislativePresident':
      if (!presidentId) return [];
      return keyed(
        `s${sessionOf(game)}`,
        SLOTS.map((slot): CardSpot => ({ kind: 'seat', id: presidentId, slot })),
      );
    case 'legislativeChancellor':
    case 'vetoPending':
      if (!chancellorId) return [];
      return keyed(`s${sessionOf(game)}`, [
        { kind: 'discard' },
        { kind: 'seat', id: chancellorId, slot: 0 },
        { kind: 'seat', id: chancellorId, slot: 1 },
      ]);
    case 'executive':
      if (game.power !== 'peek' || !presidentId) return [];
      return keyed(
        `p${game.log.length}`,
        SLOTS.map((slot): CardSpot => ({ kind: 'deck', id: presidentId, slot })),
      );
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
