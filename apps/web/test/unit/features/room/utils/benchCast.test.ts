import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATAR_COUNT } from '@secret-hitler/core';
import { benchCast } from '../../../../../features/room/utils/benchCast.ts';

test('benchCast: bench i seats character i', () => {
  assert.deepEqual(benchCast(null, 4), [0, 1, 2, 3]);
});

test('benchCast: the character you pick hands their bench to the first spare', () => {
  assert.deepEqual(benchCast(2, 4), [0, 1, 4, 3]);
});

test('benchCast: a pick with no bench leaves every bench as it was', () => {
  assert.deepEqual(benchCast(10, 4), [0, 1, 2, 3]);
});

test('benchCast: every bench is seated, nobody twice, never you', () => {
  for (let avatar = 0; avatar < AVATAR_COUNT; avatar++) {
    const seated = benchCast(avatar, 8);
    assert.ok(seated.every((c) => Number.isInteger(c)));
    assert.equal(new Set(seated).size, 8);
    assert.ok(!seated.includes(avatar));
  }
});

test('benchCast: needs a spare character for your seat', () => {
  assert.doesNotThrow(() => benchCast(0, AVATAR_COUNT - 1));
  assert.throws(() => benchCast(null, AVATAR_COUNT), RangeError);
  assert.throws(() => benchCast(null, -1), RangeError);
});
