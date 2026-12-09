import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settle, stampsIn, ticked } from '../../../../shared/utils/settled.ts';

const stamping = (settled: number, count: number, total = 6) =>
  Array.from({ length: total }, (_, i) => i).filter((i) => stampsIn(i, settled, count));

test('stampsIn: a board opened mid-game shows its filled slots still', () => {
  assert.deepEqual(stamping(3, 3), []);
  assert.deepEqual(stamping(0, 0), []);
});

test('stampsIn: only slots filled after the board appeared stamp in', () => {
  assert.deepEqual(stamping(3, 4), [3]);
  assert.deepEqual(stamping(2, 5), [2, 3, 4]);
  // The Register opens one below the count, so only the policy it reports stamps.
  assert.deepEqual(stamping(4 - 1, 4), [3]);
});

test('settle: the mark only drops, so a reset count stamps again as it refills', () => {
  assert.equal(settle(3, 4), 3);
  assert.equal(settle(3, 0), 0);
  const afterReset = settle(settle(2, 0), 1);
  assert.equal(afterReset, 0);
  assert.deepEqual(stamping(afterReset, 1, 3), [0]);
});

test('ticked: a count shown on arrival sits still, each change on screen ticks once', () => {
  const first = { count: 17, ticks: 0 };
  assert.equal(ticked(first, 17), first, 'an unchanged count keeps its state');
  const drawn = ticked(first, 14);
  assert.deepEqual(drawn, { count: 14, ticks: 1 });
  assert.equal(ticked(drawn, 14), drawn);
  assert.deepEqual(ticked(drawn, 17), { count: 17, ticks: 2 }, 'a reshuffle ticks too');
});
