import {
  createGame,
  createSeededRng,
  project,
  type GameState,
  type LobbySeat,
  type PlayerId,
  type PlayerView,
  type Role,
} from '@secret-hitler/core';

/** Ten seats; a game takes the first `n`. One long name, to see it truncate. */
const NAMES = ['Ada', 'Sam', 'Lin', 'Max', 'Zoe', 'Ben', 'Cy', 'Margarethe Vos', 'Gus', 'Fay'];
const SEATS = NAMES.map((name, i) => ({ id: `r${i}`, name }));

export const ROLE_ROSTER: LobbySeat[] = SEATS.map((s, i) => ({
  ...s,
  avatar: (i * 5 + 2) % 20,
  connected: true,
}));

export type RoleStory = { label: string; game: PlayerView; youId: PlayerId };

const gameOf = (n: number) => createGame(SEATS.slice(0, n), createSeededRng(n * 7));

const seatOf = (state: GameState, role: Role, skip = 0) =>
  state.players.filter((p) => p.role === role)[skip]!.id;

/** The viewer, as President, has looked at each of `targets`' party cards. */
function investigated(state: GameState, viewer: PlayerId, count: number): GameState {
  const targets = state.players.filter((p) => p.id !== viewer && p.alive).slice(0, count);
  return {
    ...state,
    investigations: targets.map((p) => ({
      presidentId: viewer,
      targetId: p.id,
      party: p.role === 'liberal' ? 'liberal' : 'fascist',
    })),
  };
}

function story(label: string, state: GameState, youId: PlayerId): RoleStory {
  return { label, game: project(state, youId), youId };
}

const five = gameOf(5);
const seven = gameOf(7);
const nine = gameOf(9);
const ten = gameOf(10);
const liberal9 = seatOf(nine, 'liberal');
const fascist10 = seatOf(ten, 'fascist');

/** Real engine views, one per thing the role sheet must say. */
export const ROLE_STORIES: RoleStory[] = [
  story('Liberal, 5p', five, seatOf(five, 'liberal')),
  story('Fascist, 7p', seven, seatOf(seven, 'fascist')),
  story('Hitler, 5p', five, seatOf(five, 'hitler')),
  story('Hitler, 7p', seven, seatOf(seven, 'hitler')),
  story('Liberal, 9p, 2 checks', investigated(nine, liberal9, 2), liberal9),
  story('Fascist, 10p, 2 checks', investigated(ten, fascist10, 2), fascist10),
];
