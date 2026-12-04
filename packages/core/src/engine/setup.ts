import { DECK, FASCIST_COUNT, MAX_PLAYERS, MIN_PLAYERS } from './constants.ts';
import { shuffle, type Rng } from './rng.ts';
import { EngineError, type GameState, type PlayerId, type Role } from './types.ts';

export interface Seat {
  id: PlayerId;
  name: string;
}

/** Seats are in table order. Roles, deck and first President are random. */
export function createGame(seats: readonly Seat[], rng: Rng): GameState {
  const count = seats.length;
  const uniqueIds = new Set(seats.map((s) => s.id)).size === count;
  if (count < MIN_PLAYERS || count > MAX_PLAYERS || !uniqueIds) {
    throw new EngineError('invalidPlayers');
  }

  const fascists = FASCIST_COUNT[count]!;
  const roles = shuffle<Role>(
    [
      'hitler',
      ...Array<Role>(fascists).fill('fascist'),
      ...Array<Role>(count - fascists - 1).fill('liberal'),
    ],
    rng,
  );

  const firstPresident = rng.int(count);
  const presidentId = seats[firstPresident]!.id;

  return {
    players: seats.map((s, i) => ({ id: s.id, name: s.name, role: roles[i]!, alive: true })),
    board: {
      liberal: 0,
      fascist: 0,
      electionTracker: 0,
      drawPile: shuffle(DECK, rng),
      discardPile: [],
    },
    turn: { phase: 'nominating', presidentId },
    rotationIndex: firstPresident,
    lastElected: null,
    investigations: [],
    sessions: [],
    log: [{ type: 'gameStarted', presidentId }],
  };
}
