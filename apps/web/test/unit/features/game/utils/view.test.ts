import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalActions } from '@secret-hitler/core';
import {
  headline,
  lastVotes,
  targetIds,
  turnActions,
} from '../../../../../features/game/utils/view.ts';
import {
  SEATS,
  newGame,
  nominateNext,
  play,
  presidentOf,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

const other = (id: string) => SEATS.find((s) => s.id !== id)!.id;

test('headline: nominating speaks to the President, others wait on them by name', () => {
  const state = newGame();
  const president = presidentOf(state);
  assert.equal(headline(view(state, president), president), 'Pick your Chancellor');
  const waiting = other(president);
  assert.equal(
    headline(view(state, waiting), waiting),
    `Waiting on ${president.toUpperCase()} to pick a Chancellor`,
  );
});

test('headline: voting asks for a vote, then counts ballots once yours is in', () => {
  const { state, chancellorId } = nominateNext(newGame());
  const president = presidentOf(state);
  assert.equal(
    headline(view(state, 'a'), 'a'),
    `Vote on ${president.toUpperCase()} and ${chancellorId.toUpperCase()}`,
  );
  const afterA = play(state, { type: 'vote', actorId: 'a', vote: 'ja' });
  assert.equal(headline(view(afterA, 'a'), 'a'), 'Votes in: 1 of 5');
});

test('headline: legislative phases name who is holding the cards', () => {
  const nominated = nominateNext(newGame());
  const state = voteAll(nominated.state);
  const president = presidentOf(state);
  assert.equal(headline(view(state, president), president), 'Discard one policy');
  const bystander = SEATS.find((s) => s.id !== president && s.id !== nominated.chancellorId)!.id;
  assert.equal(
    headline(view(state, bystander), bystander),
    `${president.toUpperCase()} is discarding a policy`,
  );
});

test('headline: game over announces the winning team', () => {
  const v = view(newGame(), 'a');
  assert.equal(headline({ ...v, phase: 'gameOver', winner: 'fascist' }, 'a'), 'Fascists win');
  assert.equal(headline({ ...v, phase: 'gameOver', winner: 'liberal' }, 'a'), 'Liberals win');
});

test('targetIds: the President can tap exactly the legal Chancellor picks, others nothing', () => {
  const state = newGame();
  const president = presidentOf(state);
  const legal = legalActions(state, president).flatMap((a) =>
    a.type === 'nominate' ? [a.chancellorId] : [],
  );
  assert.deepEqual(targetIds(turnActions(view(state, president))), legal);
  assert.deepEqual(targetIds(turnActions(view(state, other(president)))), []);
});

test('turnActions: claims never count as a turn', () => {
  const v = view(newGame(), 'a');
  const withClaim = { ...v, actions: [{ type: 'claim' as const, actorId: 'a', liberals: 1 }] };
  assert.deepEqual(turnActions(withClaim), []);
});

test('lastVotes: hidden while voting, shown after the election, none before the first one', () => {
  const fresh = newGame();
  assert.equal(lastVotes(view(fresh, 'a')), null);
  const { state } = nominateNext(fresh);
  assert.equal(lastVotes(view(state, 'a')), null);
  const after = voteAll(state, 'nein');
  assert.deepEqual(
    lastVotes(view(after, 'a')),
    Object.fromEntries(SEATS.map((s) => [s.id, 'nein'])),
  );
});
