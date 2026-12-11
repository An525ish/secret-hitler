import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cueFacts } from '../../../../../features/game/utils/cueFacts.ts';
import { SEATS, newGame, nominateNext, presidentOf, view } from '../../../../helpers/views.ts';

test('cueFacts: you wait on the President, whose portrait shows', () => {
  const state = newGame();
  const president = presidentOf(state);
  const watcher = SEATS.find((s) => s.id !== president)!.id;
  assert.deepEqual(cueFacts(view(state, watcher)), { title: 'Nomination', faces: [president] });
});

test('cueFacts: on your own move the paper is yours, with no portrait', () => {
  const state = newGame();
  assert.deepEqual(cueFacts(view(state, presidentOf(state))), { title: 'Your move', faces: [] });
});

test('cueFacts: the vote shows both names up, for every seat', () => {
  const { state, chancellorId } = nominateNext(newGame());
  const president = presidentOf(state);
  for (const { id } of SEATS) {
    const facts = cueFacts(view(state, id));
    assert.equal(facts.title, 'The vote');
    assert.deepEqual(facts.faces, [president, chancellorId]);
  }
});
