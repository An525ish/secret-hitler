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
export const SEATS = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id.toUpperCase() }));

const rng = createSeededRng(7);

export function newGame(): GameState {
  return createGame(SEATS, createSeededRng(1));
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

export const view = (state: GameState, viewer: string): PlayerView => project(state, viewer);

export function roomView(overrides: Partial<RoomView> = {}): RoomView {
  return { code: 'ABCD', version: 1, youId: 'a', hostId: 'a', seats: [], game: null, ...overrides };
}
