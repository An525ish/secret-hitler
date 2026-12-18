import {
  apply,
  createGame,
  createSeededRng,
  project,
  type Action,
  type GameState,
  type PlayerView,
  type RoomView,
} from '@secret-hitler/core';

/** Real engine views from a seeded game, so tests see exactly what the server would send. */
const seatsOf = (n: number) =>
  [...'abcdefghij'].slice(0, n).map((id) => ({ id, name: id.toUpperCase() }));

export const SEATS = seatsOf(5);

const rng = createSeededRng(7);

/** A fresh game with `n` seats (5 to 10) named a, b, c… The other helpers assume the default 5. */
export function newGame(n = 5): GameState {
  return createGame(seatsOf(n), createSeededRng(1));
}

export function play(state: GameState, action: Action): GameState {
  return apply(state, action, rng);
}

export function presidentOf(state: GameState): string {
  if (!('presidentId' in state.turn)) throw new Error('No President in this phase');
  return state.turn.presidentId;
}

export function nominateNext(state: GameState): { state: GameState; chancellorId: string } {
  const presidentId = presidentOf(state);
  const chancellorId = SEATS.find((s) => s.id !== presidentId)!.id;
  return {
    state: play(state, { type: 'nominate', actorId: presidentId, chancellorId }),
    chancellorId,
  };
}

export function voteAll(state: GameState, vote: 'ja' | 'nein' = 'ja'): GameState {
  return SEATS.reduce((s, { id }) => play(s, { type: 'vote', actorId: id, vote }), state);
}

/** Elect, then President and Chancellor each discard index 0. */
export function legislate(state: GameState, chancellorId: string): GameState {
  const afterVote = voteAll(
    play(state, { type: 'nominate', actorId: presidentOf(state), chancellorId }),
  );
  const presidentId = presidentOf(afterVote);
  const afterPresident = play(afterVote, { type: 'discard', actorId: presidentId, index: 0 });
  return play(afterPresident, { type: 'discard', actorId: chancellorId, index: 0 });
}

export const view = (state: GameState, viewer: string): PlayerView => project(state, viewer);

export function roomView(overrides: Partial<RoomView> = {}): RoomView {
  return {
    code: 'ABCD',
    version: 1,
    youId: 'a',
    hostId: 'a',
    callUrl: null,
    seats: [],
    game: null,
    ...overrides,
  };
}
