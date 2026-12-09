import {
  apply,
  createGame,
  createSeededRng,
  legalActions,
  project,
  type Action,
  type GameState,
  type LobbySeat,
  type PlayerId,
  type Policy,
} from '@secret-hitler/core';

/** Real engine views for the gallery's close-ups and Registers, seen as the server sends them. */
const NAMES = ['Ada', 'Sam', 'Lin', 'Max', 'Zoe', 'Ben', 'Kit'];
const ALL = NAMES.map((name, i) => ({ id: `p${i}`, name }));
export const SEATS = ALL.slice(0, 5);

export const ROSTER: LobbySeat[] = SEATS.map((s, i) => ({ ...s, avatar: i * 2, connected: true }));

const rng = () => createSeededRng(3);

export function presidentOf(state: GameState): PlayerId {
  return 'presidentId' in state.turn ? state.turn.presidentId : SEATS[0]!.id;
}

function chancellorOf(state: GameState): PlayerId {
  return 'chancellorId' in state.turn ? state.turn.chancellorId : SEATS[1]!.id;
}

/** Plays the first legal action of `actorId` that passes `pick`; none leaves the game as is. */
export function act(
  state: GameState,
  actorId: PlayerId,
  pick: (a: Action) => boolean,
  seed = rng(),
): GameState {
  const action = legalActions(state, actorId).find(pick);
  return action ? apply(state, action, seed) : state;
}

/** The first legal nominee, passing over `avoid`. */
export const nominate = (state: GameState, avoid?: PlayerId) =>
  act(state, presidentOf(state), (a) => a.type === 'nominate' && a.chancellorId !== avoid);

export const voteAll = (state: GameState, vote: 'ja' | 'nein') =>
  state.players.reduce(
    (s, { id }) => act(s, id, (a) => a.type === 'vote' && a.vote === vote),
    state,
  );

/** Discards the first card that isn't `keep`, so `keep` survives the hand when it can. */
function discardFor(state: GameState, actorId: PlayerId, keep: Policy): GameState {
  const hand = project(state, actorId).hand ?? [];
  const index = Math.max(
    0,
    hand.findIndex((p) => p !== keep),
  );
  return act(state, actorId, (a) => a.type === 'discard' && a.index === index);
}

/** A government elected (never with `avoid` as Chancellor), both officers steering toward `want`. */
export function enact(state: GameState, want: Policy, avoid?: PlayerId): GameState {
  const elected = voteAll(nominate(state, avoid), 'ja');
  const passed = discardFor(elected, presidentOf(elected), want);
  return discardFor(passed, chancellorOf(passed), want);
}

/** A new game for the first `players` names, dealt from `seed`. */
export const fresh = (players = 5, seed = 3) =>
  createGame(ALL.slice(0, players), createSeededRng(seed));

const first = enact(fresh(), 'fascist');
const voting = nominate(fresh());
const drawn = voteAll(voting, 'ja');
const passed = discardFor(drawn, presidentOf(drawn), 'liberal');

/** A bystander's ballot, the President's three cards, the Chancellor's two, and a claim. */
export const VIEWS = {
  vote: project(voting, SEATS.find((s) => s.id !== presidentOf(voting))!.id),
  discard: project(drawn, presidentOf(drawn)),
  enact: project(passed, chancellorOf(passed)),
  claims: project(first, presidentOf(fresh())),
};
