import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame,
  createSeededRng,
  type GameState,
  type PlayerView,
  type Policy,
} from '@secret-hitler/core';
import { momentsSince } from '../../../../../features/game/utils/moments.ts';
import { registerFor } from '../../../../../features/game/utils/register.ts';
import {
  newGame,
  nominateNext,
  play,
  presidentOf,
  SEATS,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

/** The index to throw away so the session leans toward `want`. */
function lean(state: GameState, want: Policy): number {
  const hand = 'hand' in state.turn ? state.turn.hand : [];
  return Math.max(0, hand.indexOf(want === 'liberal' ? 'fascist' : 'liberal'));
}

const hitlerOf = (state: GameState) => state.players.find((p) => p.role === 'hitler')!.id;

/**
 * Nominates the first eligible Chancellor who isn't Hitler, elects them with every living vote,
 * and steers the hand toward `want`. Null when Hitler is the only one eligible.
 */
function trySession(state: GameState, want: Policy) {
  const presidentId = presidentOf(state);
  const nominate = view(state, presidentId).actions.find(
    (a) => a.type === 'nominate' && a.chancellorId !== hitlerOf(state),
  );
  if (nominate?.type !== 'nominate') return null;
  const elected = state.players
    .filter((p) => p.alive)
    .reduce((s, p) => play(s, { type: 'vote', actorId: p.id, vote: 'ja' }), play(state, nominate));
  const discarded = play(elected, {
    type: 'discard',
    actorId: presidentId,
    index: lean(elected, want),
  });
  const chancellorId = nominate.chancellorId;
  const after = play(discarded, {
    type: 'discard',
    actorId: chancellorId,
    index: lean(discarded, want),
  });
  return { state: after, presidentId, chancellorId };
}

function session(state: GameState, want: Policy) {
  const done = trySession(state, want);
  assert.ok(done, 'only Hitler can be nominated');
  return done;
}

/** Sessions leaning toward `want` until `done`; powers go on anyone but Hitler. Null if stuck. */
function tryPlayTo(start: GameState, want: Policy, done: (s: GameState) => boolean) {
  let last = { state: start, presidentId: '', chancellorId: '' };
  for (let i = 0; i < 40 && !done(last.state); i++) {
    const { state } = last;
    if (state.turn.phase === 'executive') {
      const use = view(state, presidentOf(state)).actions.find(
        (a) => a.type === 'usePower' && a.targetId !== hitlerOf(state),
      );
      if (!use) return null;
      last = { ...last, state: play(state, use) };
    } else {
      const next = trySession(state, want);
      if (!next) return null;
      last = next;
    }
  }
  return done(last.state) ? last : null;
}

/** The first seeded deal that plays through to `done`. */
function playTo(want: Policy, done: (s: GameState) => boolean, from = 1) {
  for (let seed = from; seed < from + 40; seed++) {
    const reached = tryPlayTo(createGame(SEATS, createSeededRng(seed)), want, done);
    if (reached) return reached;
  }
  throw new Error('No deal plays through');
}

/** The first seeded deal whose opening session can enact a Liberal policy. */
function liberalOpening() {
  for (let seed = 1; seed < 50; seed++) {
    const opened = session(createGame(SEATS, createSeededRng(seed)), 'liberal');
    if (opened.state.board.liberal === 1) return opened;
  }
  throw new Error('No seed opens with a Liberal policy');
}

function failElection(state: GameState): GameState {
  return voteAll(nominateNext(state).state, 'nein');
}

const failThree = (state: GameState) => failElection(failElection(failElection(state)));

function lastEnactment(game: PlayerView) {
  const enact = momentsSince(game.log, 0).findLast((m) => m.kind === 'enact');
  assert.ok(enact?.kind === 'enact');
  return enact;
}

const registerOf = (state: GameState) => {
  const game = view(state, 'a');
  return registerFor(game, lastEnactment(game));
};

const name = (id: string) => id.toUpperCase();

test('registerFor: names the government that passed a Liberal policy', () => {
  const { state, presidentId, chancellorId } = liberalOpening();
  assert.deepEqual(registerOf(state), {
    kicker: 'Policy enacted',
    headline: `${name(presidentId)} and ${name(chancellorId)} pass a Liberal policy`,
    round: 1,
    liberal: 1,
    fascist: 0,
    veto: false,
    next: null,
  });
});

test('registerFor: names the government that passed a Fascist policy, tracks counted so far', () => {
  const { state, presidentId, chancellorId } = session(liberalOpening().state, 'fascist');
  assert.deepEqual(registerOf(state), {
    kicker: 'Policy enacted',
    headline: `${name(presidentId)} and ${name(chancellorId)} pass a Fascist policy`,
    round: 2,
    liberal: 1,
    fascist: 1,
    veto: false,
    next: null,
  });
});

test('registerFor: the Fascist slot with a power names the President who must use it', () => {
  const last = playTo('fascist', (s) => s.board.fascist === 3);
  assert.deepEqual(registerOf(last.state).next, {
    insignia: 'peek',
    line: `${name(last.presidentId)} sees the next three policies`,
    skipped: false,
  });
});

test('registerFor: the fifth Fascist policy unlocks the veto beside its execution', () => {
  const last = playTo('fascist', (s) => s.board.fascist === 5);
  const register = registerOf(last.state);
  assert.equal(register.veto, true);
  assert.deepEqual(register.next, {
    insignia: 'execution',
    line: `${name(last.presidentId)} must execute a player`,
    skipped: false,
  });
});

test('registerFor: the last slot of either track carries the laurel and the win', () => {
  const fascists = playTo('fascist', (s) => s.board.fascist === 6);
  const fascistWin = registerOf(fascists.state);
  assert.equal(fascistWin.veto, false, 'the veto was unlocked a policy ago');
  assert.deepEqual(fascistWin.next, { insignia: 'laurel', line: 'Fascists win', skipped: false });

  const liberals = playTo('liberal', (s) => s.board.liberal === 5);
  assert.deepEqual(registerOf(liberals.state).next, {
    insignia: 'laurel',
    line: 'Liberals win',
    skipped: false,
  });
});

test('registerFor: a failed vote counts as a round but the government is the one voted in', () => {
  const { state, presidentId, chancellorId } = session(failElection(newGame()), 'liberal');
  const register = registerOf(state);
  assert.equal(register.round, 2);
  assert.match(register.headline, new RegExp(`^${name(presidentId)} and ${name(chancellorId)} `));
});

test('registerFor: chaos names nobody and says it forced the policy', () => {
  const game = view(failThree(newGame()), 'a');
  const enact = lastEnactment(game);
  assert.equal(enact.chaos, true);
  const label = enact.policy === 'liberal' ? 'Liberal' : 'Fascist';
  assert.deepEqual(registerFor(game, enact), {
    kicker: 'Forced by chaos',
    headline: `The people pass a ${label} policy`,
    round: 3,
    liberal: enact.policy === 'liberal' ? 1 : 0,
    fascist: enact.policy === 'fascist' ? 1 : 0,
    veto: false,
    next: null,
  });
});

test('registerFor: chaos on a power slot says the power is skipped', () => {
  for (let seed = 1; seed < 40; seed++) {
    const start = createGame(SEATS, createSeededRng(seed));
    const reached = tryPlayTo(start, 'fascist', (s) => s.board.fascist === 2);
    const state = reached && failThree(reached.state);
    if (state?.board.fascist !== 3) continue;
    assert.deepEqual(registerOf(state).next, {
      insignia: 'peek',
      line: 'Chaos skips the power',
      skipped: true,
    });
    return;
  }
  assert.fail('No seed lets chaos fill the third Fascist slot');
});

test('registerFor: a queued enactment shows the tracks as they stood then, not now', () => {
  const second = session(liberalOpening().state, 'fascist');
  const game = view(second.state, 'a');
  const [early] = momentsSince(game.log, 0).filter((m) => m.kind === 'enact');
  assert.ok(early?.kind === 'enact');
  const { liberal, fascist } = registerFor(game, early);
  assert.deepEqual({ liberal, fascist }, { liberal: 1, fascist: 0 });
});

test('registerFor: public facts only, so every seat reads the same proclamation', () => {
  const { state } = session(newGame(), 'fascist');
  const pages = SEATS.map(({ id }) => {
    const game = view(state, id);
    return registerFor(game, lastEnactment(game));
  });
  for (const page of pages) assert.deepEqual(page, pages[0]);
});
