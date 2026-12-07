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

/** Nominates the first eligible Chancellor, elects them, and steers the hand toward `want`. */
function session(state: GameState, want: Policy) {
  const presidentId = presidentOf(state);
  const nominate = view(state, presidentId).actions.find((a) => a.type === 'nominate');
  assert.ok(nominate?.type === 'nominate');
  const elected = voteAll(play(state, nominate));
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

function lastEnactment(game: PlayerView) {
  const enact = momentsSince(game.log, 0).findLast((m) => m.kind === 'enact');
  assert.ok(enact?.kind === 'enact');
  return enact;
}

const name = (id: string) => id.toUpperCase();

test('registerFor: names the government that enacted a Liberal policy', () => {
  const { state, presidentId, chancellorId } = liberalOpening();
  const game = view(state, 'a');
  const enact = lastEnactment(game);
  assert.equal(enact.policy, 'liberal');
  assert.deepEqual(registerFor(game, enact), {
    edition: 1,
    dateline: 'Round 1',
    headline: `${name(presidentId)} and ${name(chancellorId)} enact a Liberal policy`,
    liberal: 1,
    fascist: 0,
    power: null,
  });
});

test('registerFor: names the government that enacted a Fascist policy, tracks counted so far', () => {
  const first = liberalOpening();
  const { state, presidentId, chancellorId } = session(first.state, 'fascist');
  const game = view(state, 'a');
  const enact = lastEnactment(game);
  assert.equal(enact.policy, 'fascist');
  assert.deepEqual(registerFor(game, enact), {
    edition: 2,
    dateline: 'Round 2',
    headline: `${name(presidentId)} and ${name(chancellorId)} enact a Fascist policy`,
    liberal: 1,
    fascist: 1,
    power: null,
  });
});

test('registerFor: the Fascist slot with a power names the President who must use it', () => {
  let last = session(newGame(), 'fascist');
  for (let i = 0; i < 8 && last.state.board.fascist < 3; i++) last = session(last.state, 'fascist');
  assert.equal(last.state.board.fascist, 3);
  const game = view(last.state, 'a');
  const register = registerFor(game, lastEnactment(game));
  assert.deepEqual(register.power, {
    name: 'peek',
    line: `${name(last.presidentId)} sees the next three policies`,
  });
  assert.equal(register.edition, register.liberal + register.fascist);
});

test('registerFor: a failed vote counts as a round but the government is the one voted in', () => {
  const { state, presidentId, chancellorId } = session(failElection(newGame()), 'liberal');
  const register = registerFor(view(state, 'a'), lastEnactment(view(state, 'a')));
  assert.equal(register.dateline, 'Round 2');
  assert.match(register.headline, new RegExp(`^${name(presidentId)} and ${name(chancellorId)} `));
});

test('registerFor: chaos names nobody, says why and grants no power', () => {
  const state = failElection(failElection(failElection(newGame())));
  const game = view(state, 'a');
  const enact = lastEnactment(game);
  assert.equal(enact.chaos, true);
  const label = enact.policy === 'liberal' ? 'Liberal' : 'Fascist';
  assert.deepEqual(registerFor(game, enact), {
    edition: 1,
    dateline: 'Round 3 · Three failed elections',
    headline: `The people enact a ${label} policy`,
    liberal: enact.policy === 'liberal' ? 1 : 0,
    fascist: enact.policy === 'fascist' ? 1 : 0,
    power: null,
  });
});

test('registerFor: a queued enactment shows the tracks as they stood then, not now', () => {
  const first = liberalOpening();
  const second = session(first.state, 'fascist');
  const game = view(second.state, 'a');
  const [early] = momentsSince(game.log, 0).filter((m) => m.kind === 'enact');
  assert.ok(early?.kind === 'enact');
  const { edition, liberal, fascist } = registerFor(game, early);
  assert.deepEqual({ edition, liberal, fascist }, { edition: 1, liberal: 1, fascist: 0 });
});

test('registerFor: public facts only, so every seat reads the same front page', () => {
  const { state } = session(newGame(), 'fascist');
  const pages = SEATS.map(({ id }) => {
    const game = view(state, id);
    return registerFor(game, lastEnactment(game));
  });
  for (const page of pages) assert.deepEqual(page, pages[0]);
});
