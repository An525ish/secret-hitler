import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  legalActions,
  type Action,
  type GameState,
  type LogEntry,
  type Policy,
  type Vote,
} from '@secret-hitler/core';
import { filmFrames, type FilmFrame } from '../../../../../features/game/utils/filmStrip.ts';
import {
  SEATS,
  legislate,
  newGame,
  nominateNext,
  play,
  presidentOf,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

type Round = Extract<FilmFrame, { kind: 'round' }>;
type Steer = { vote?: Vote; veto?: boolean };

const nein: Steer = { vote: 'nein' };
const other = (id: string) => SEATS.find((s) => s.id !== id)!.id;
const rounds = (frames: FilmFrame[]) => frames.filter((f): f is Round => f.kind === 'round');
const ballots = (vote: Vote) => Object.fromEntries(SEATS.map((s) => [s.id, vote]));
const elections = (state: GameState) => state.log.filter((e) => e.type === 'election').length;
const logHas = (type: LogEntry['type']) => (state: GameState) =>
  state.log.some((e) => e.type === type);

/** Same seats and roles, but every card in the deck is Fascist, so each session enacts one. */
function fascistDeck(n: number): GameState {
  const state = newGame(n);
  const drawPile = state.board.drawPile.map((): Policy => 'fascist');
  return { ...state, board: { ...state.board, drawPile } };
}

/** Never picks Hitler as Chancellor or as a power target, so the game runs its full length. */
function pick(actions: Action[], state: GameState, { vote = 'ja', veto = false }: Steer): Action {
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  const preferred = actions.find((a) => {
    switch (a.type) {
      case 'nominate':
        return a.chancellorId !== hitler;
      case 'usePower':
        return a.targetId !== hitler;
      case 'vote':
        return a.vote === vote;
      case 'proposeVeto':
        return veto;
      default:
        return false;
    }
  });
  return preferred ?? actions[0]!;
}

/** The turn moves of whoever has to act next. Claims are never part of a turn. */
function turnOf(state: GameState): Action[] {
  for (const { id } of state.players) {
    const actions = legalActions(state, id).filter((a) => a.type !== 'claim');
    if (actions.length > 0) return actions;
  }
  throw new Error(`No one can act in ${state.turn.phase}`);
}

function runUntil(start: GameState, done: (s: GameState) => boolean, steer: Steer = {}) {
  let state = start;
  for (let step = 0; step < 500; step++) {
    if (done(state)) return state;
    state = play(state, pick(turnOf(state), state, steer));
  }
  throw new Error(`Gave up in ${state.turn.phase}`);
}

/** 7 seats, all-Fascist deck: three powers, two deaths, three vetoes, then chaos ends it. */
const midGame = runUntil(fascistDeck(7), (s) => s.board.fascist === 3, { veto: true });
const fullGame = runUntil(midGame, (s) => s.turn.phase === 'gameOver', { veto: true });

test('filmFrames: an elected session is one round with its vote and policy', () => {
  const president = presidentOf(newGame());
  const chancellor = other(president);
  const state = legislate(newGame(), chancellor);
  const [policy] = state.log.flatMap((e) => (e.type === 'policyEnacted' ? [e.policy] : []));

  assert.deepEqual(filmFrames(view(state, 'a')), [
    {
      kind: 'round',
      key: 'r1',
      round: 1,
      presidentId: president,
      chancellorId: chancellor,
      vote: { ja: 5, nein: 0, passed: true, votes: ballots('ja') },
      policy,
      vetoed: false,
      power: null,
      claims: [],
    },
  ]);
});

test('filmFrames: a nomination opens a round; a failed vote fills the tally, no policy', () => {
  const { state: nominated, chancellorId } = nominateNext(newGame());
  const open: Round = {
    kind: 'round',
    key: 'r1',
    round: 1,
    presidentId: presidentOf(nominated),
    chancellorId,
    vote: null,
    policy: null,
    vetoed: false,
    power: null,
    claims: [],
  };

  assert.deepEqual(filmFrames(view(nominated, 'a')), [open]);
  assert.deepEqual(filmFrames(view(voteAll(nominated, 'nein'), 'a')), [
    { ...open, vote: { ja: 0, nein: 5, passed: false, votes: ballots('nein') } },
  ]);
});

test('filmFrames: three failed elections add a chaos frame after the third round', () => {
  const state = runUntil(newGame(), logHas('policyEnacted'), nein);
  const at = state.log.findIndex((e) => e.type === 'policyEnacted');
  const entry = state.log[at];
  assert.ok(entry?.type === 'policyEnacted' && entry.chaos);

  const frames = filmFrames(view(state, 'a'));
  assert.deepEqual(
    frames.map((f) => f.key),
    ['r1', 'r2', 'r3', `chaos${at}`],
  );
  assert.deepEqual(frames.at(-1), { kind: 'chaos', key: `chaos${at}`, policy: entry.policy });
  assert.ok(rounds(frames).every((r) => r.vote?.passed === false && r.policy === null));
});

test('filmFrames: a late claim skips later rounds with no session and lands on its own', () => {
  const president = presidentOf(newGame());
  const chancellor = other(president);
  const later = runUntil(legislate(newGame(), chancellor), (s) => elections(s) === 6, nein);
  const byChancellor = play(later, { type: 'claim', actorId: chancellor, liberals: 0 });
  const claimed = play(byChancellor, { type: 'claim', actorId: president, liberals: 1 });

  const all = rounds(filmFrames(view(claimed, 'a')));
  assert.equal(all.length, 6);
  assert.equal(all[5]?.presidentId, president);
  assert.deepEqual(all[0]?.claims, [
    { playerId: chancellor, office: 'chancellor', liberals: 0 },
    { playerId: president, office: 'president', liberals: 1 },
  ]);
  assert.ok(all.slice(1).every((r) => r.claims.length === 0));
});

test('filmFrames: a claim with no session behind it is dropped', () => {
  const v = view(voteAll(nominateNext(newGame()).state, 'nein'), 'a');
  const stray: LogEntry = {
    type: 'claim',
    playerId: presidentOf(newGame()),
    office: 'president',
    liberals: 2,
  };
  assert.deepEqual(filmFrames({ ...v, log: [...v.log, stray] }), filmFrames(v));
});

test('filmFrames: a peek is the power of the round that enacted it, with no target', () => {
  const state = runUntil(fascistDeck(5), logHas('peeked'));
  const withPower = rounds(filmFrames(view(state, 'a'))).filter((r) => r.power);
  assert.deepEqual(
    withPower.map((r) => [r.round, r.policy, r.power]),
    [[3, 'fascist', { power: 'peek', targetId: null }]],
  );
});

test('filmFrames: each power lands on the round that enacted it, with its target', () => {
  const enacted = rounds(filmFrames(view(fullGame, 'a'))).filter((r) => r.policy);
  const targets = fullGame.log.flatMap((e) => ('targetId' in e ? [e.targetId] : []));

  assert.deepEqual(
    enacted.map((r) => r.power?.power ?? null),
    [null, 'investigate', 'specialElection', 'execution', 'execution'],
  );
  assert.deepEqual(
    enacted.flatMap((r) => (r.power ? [r.power.targetId] : [])),
    targets,
  );
});

test('filmFrames: an accepted veto marks an elected round with no policy and no power', () => {
  const frames = filmFrames(view(fullGame, 'a'));
  const vetoed = rounds(frames).filter((r) => r.vetoed);
  const at = fullGame.log.findIndex((e) => e.type === 'policyEnacted' && e.chaos);

  assert.equal(vetoed.length, 3);
  assert.ok(vetoed.every((r) => r.vote?.passed && r.policy === null && r.power === null));
  assert.deepEqual(frames.at(-2), { kind: 'chaos', key: `chaos${at}`, policy: 'fascist' });
});

test('filmFrames: the cast frame comes last, only at game over, in seat order', () => {
  assert.ok(filmFrames(view(midGame, 'a')).every((f) => f.kind !== 'cast'));
  assert.deepEqual(filmFrames(view(fullGame, 'a')).at(-1), {
    kind: 'cast',
    key: 'cast',
    winner: 'fascist',
    reason: 'fascistPolicies',
    players: fullGame.players.map(({ id, role, alive }) => ({ id, role, alive })),
  });
  assert.equal(fullGame.players.filter((p) => !p.alive).length, 2);
});

test('filmFrames: keys are unique and stay put as the game goes on', () => {
  const early = filmFrames(view(midGame, 'a')).map((f) => f.key);
  const late = filmFrames(view(fullGame, 'a')).map((f) => f.key);

  assert.equal(new Set(late).size, late.length);
  assert.deepEqual(late.slice(0, early.length), early);
  assert.deepEqual(
    rounds(filmFrames(view(fullGame, 'a'))).map((r) => r.key),
    Array.from({ length: elections(fullGame) }, (_, i) => `r${i + 1}`),
  );
});

test('filmFrames: every seat sees the same frames mid-game and at game over', () => {
  for (const state of [midGame, fullGame]) {
    const ref = filmFrames(view(state, 'a'));
    for (const { id } of state.players) assert.deepEqual(filmFrames(view(state, id)), ref);
  }
  const officer = fullGame.sessions[0]!.presidentId;
  const bystander = fullGame.players.find((p) => p.id !== officer)!.id;
  assert.notDeepEqual(view(fullGame, officer).mySessions, view(fullGame, bystander).mySessions);
});
