import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATAR_COUNT } from '@secret-hitler/core';
import { CHARACTERS } from '../../../../shared/components/art/characters.ts';
import { characterOf, wrapAvatar } from '../../../../shared/utils/avatar.ts';

test('wrapAvatar: truncates toward zero, then wraps into [0, AVATAR_COUNT)', () => {
  assert.equal(wrapAvatar(0), 0);
  assert.equal(wrapAvatar(AVATAR_COUNT - 1), AVATAR_COUNT - 1);
  assert.equal(wrapAvatar(AVATAR_COUNT), 0);
  assert.equal(wrapAvatar(-1), AVATAR_COUNT - 1);
  assert.equal(wrapAvatar(3.7), 3);
  assert.equal(wrapAvatar(-3.7), AVATAR_COUNT - 3);
});

test('wrapAvatar: non-finite input falls back to 0', () => {
  assert.equal(wrapAvatar(Number.NaN), 0);
  assert.equal(wrapAvatar(Number.POSITIVE_INFINITY), 0);
  assert.equal(wrapAvatar(Number.NEGATIVE_INFINITY), 0);
});

test('characterOf: wraps out-of-range avatars onto the character list', () => {
  assert.deepEqual(characterOf(AVATAR_COUNT), characterOf(0));
  assert.deepEqual(characterOf(-1), CHARACTERS[CHARACTERS.length - 1]);
});

test('CHARACTERS: one entry per avatar slot with unique ids and labels', () => {
  assert.equal(CHARACTERS.length, AVATAR_COUNT);
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length);
  assert.equal(new Set(CHARACTERS.map((c) => c.label)).size, CHARACTERS.length);
});

test('CHARACTERS: labels keep their slot order so saved avatars stay the same character', () => {
  assert.deepEqual(
    CHARACTERS.map((c) => c.label),
    [
      'Round glasses',
      'Fedora',
      'Cloche hat',
      'Bowler',
      'Flat cap',
      'Beret',
      'Pillbox veil',
      'Bow tie',
      'Headscarf',
      'Newsboy cap',
      'Pipe and tweed',
      'Pearl necklace',
    ],
  );
});

test('CHARACTERS: ids are kebab-case slugs', () => {
  for (const { id } of CHARACTERS) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test('CHARACTERS: hues are integers in [0, 360) and neighbours sit at least 25 degrees apart', () => {
  const hues = CHARACTERS.map((c) => c.hue);
  assert.ok(hues.every((h) => Number.isInteger(h) && h >= 0 && h < 360));
  for (let i = 0; i < hues.length; i++) {
    const next = (i + 1) % hues.length;
    const diff = Math.abs((hues[next] ?? 0) - (hues[i] ?? 0));
    assert.ok(Math.min(diff, 360 - diff) >= 25, `hues ${i} and ${next} are too close`);
  }
});
