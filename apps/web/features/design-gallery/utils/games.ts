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
  type PlayerView,
  type Policy,
} from '@secret-hitler/core';

/** Real engine views for the gallery's close-ups and Registers, seen as the server sends them. */
const NAMES = ['Ada', 'Sam', 'Lin', 'Max', 'Zoe'];
const SEATS = NAMES.map((name, i) => ({ id: `p${i}`, name }));

export const ROSTER: LobbySeat[] = SEATS.map((s, i) => ({ ...s, avatar: i * 2, connected: true }));

const rng = () => createSeededRng(3);

function presidentOf(state: GameState): PlayerId {
  return 'presidentId' in state.turn ? state.turn.presidentId : SEATS[0]!.id;
}

function chancellorOf(state: GameState): PlayerId {
  return 'chancellorId' in state.turn ? state.turn.chancellorId : SEATS[1]!.id;
}

/** Plays the first legal action of `actorId` that passes `pick`; none leaves the game as is. */
function act(
  state: GameState,
  actorId: PlayerId,
  pick: (a: Action) => boolean,
  seed = rng(),
): GameState {
  const action = legalActions(state, actorId).find(pick);
  return action ? apply(state, action, seed) : state;
}

const nominate = (state: GameState) => act(state, presidentOf(state), (a) => a.type === 'nominate');

const voteAll = (state: GameState, vote: 'ja' | 'nein') =>
  SEATS.reduce((s, { id }) => act(s, id, (a) => a.type === 'vote' && a.vote === vote), state);

/** Discards the first card that isn't `keep`, so `keep` survives the hand when it can. */
function discardFor(state: GameState, actorId: PlayerId, keep: Policy): GameState {
  const hand = project(state, actorId).hand ?? [];
  const index = Math.max(
    0,
    hand.findIndex((p) => p !== keep),
  );
  return act(state, actorId, (a) => a.type === 'discard' && a.index === index);
}

/** A government elected, then both officers steering toward `want`. */
function enact(state: GameState, want: Policy): GameState {
  const elected = voteAll(nominate(state), 'ja');
  const passed = discardFor(elected, presidentOf(elected), want);
  return discardFor(passed, chancellorOf(passed), want);
}

const fresh = () => createGame(SEATS, rng());

/** Three failed elections in a row: the top policy goes through on its own. */
function chaos(): GameState {
  let state = fresh();
  for (let i = 0; i < 3; i++) state = voteAll(nominate(state), 'nein');
  return state;
}

type Enacted = {
  game: PlayerView;
  moment: { kind: 'enact'; at: number; policy: Policy; chaos: boolean };
};

/** The newest enactment in a view, shaped like the moment the queue would play. */
function lastEnactment(game: PlayerView): Enacted {
  const at = game.log.findLastIndex((e) => e.type === 'policyEnacted');
  const entry = game.log[at];
  if (entry?.type !== 'policyEnacted') throw new Error('No enactment in this game');
  return { game, moment: { kind: 'enact', at, policy: entry.policy, chaos: entry.chaos } };
}

const first = enact(fresh(), 'fascist');
const second = enact(first, 'liberal');
const third = enact(second, 'fascist');

/** The Register for a government's Liberal, a government's Fascist, and a chaos enactment. */
export const REGISTERS: Enacted[] = [second, third, chaos()].map((state) =>
  lastEnactment(project(state, SEATS[0]!.id)),
);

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
