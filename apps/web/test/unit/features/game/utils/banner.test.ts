import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bannerFor, bannerParts } from '../../../../../features/game/utils/banner.ts';
import { headline } from '../../../../../features/game/utils/view.ts';
import { SEATS, newGame, presidentOf, view } from '../../../../helpers/views.ts';

const lit = (text: string, names: string[]) =>
  bannerParts(text, names)
    .filter((p) => p.name)
    .map((p) => p.text);

test('bannerParts: marks whole names and keeps every character', () => {
  const text = 'Waiting on Ben to pick a Chancellor';
  const parts = bannerParts(text, ['Ben', 'Cy']);
  assert.deepEqual(parts, [
    { text: 'Waiting on ', name: false },
    { text: 'Ben', name: true },
    { text: ' to pick a Chancellor', name: false },
  ]);
  assert.equal(parts.map((p) => p.text).join(''), text);
});

test('bannerParts: never lights a name inside a word', () => {
  assert.deepEqual(lit('Votes in: 1 of 5', ['Vo', 'ote', 'Al']), []);
  assert.deepEqual(lit('Alex wants to veto', ['Al', 'Alex']), ['Alex']);
});

test('bannerParts: longer names win, and spaces or emoji in names still match', () => {
  assert.deepEqual(lit('Vote on Ada Lovelace and Ada', ['Ada', 'Ada Lovelace']), [
    'Ada Lovelace',
    'Ada',
  ]);
  assert.deepEqual(lit('Vote on 🦊 Fox and Zoë', ['🦊 Fox', 'Zoë']), ['🦊 Fox', 'Zoë']);
});

test('bannerFor: the headline, loud on your turn and quiet while you wait', () => {
  const state = newGame();
  const president = presidentOf(state);
  const waiting = SEATS.find((s) => s.id !== president)!.id;

  const yours = bannerFor(view(state, president));
  assert.equal(yours.text, headline(view(state, president), president));
  assert.equal(yours.tone, 'turn');

  const theirs = bannerFor(view(state, waiting));
  assert.equal(theirs.text, headline(view(state, waiting), waiting));
  assert.equal(theirs.tone, 'wait');
  assert.deepEqual(
    theirs.parts.filter((p) => p.name).map((p) => p.text),
    [president.toUpperCase()],
  );
});

test('bannerFor: game over is loud for everyone', () => {
  const v = view(newGame(), 'a');
  assert.equal(bannerFor({ ...v, phase: 'gameOver', winner: 'liberal' }).tone, 'turn');
});
