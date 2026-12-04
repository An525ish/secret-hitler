import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATAR_COUNT } from '@secret-hitler/core';
import { avatarHue, initials } from '../../../../shared/utils/avatar.ts';

test('initials: one word gives one letter, many words give first and last', () => {
  assert.equal(initials('ada'), 'A');
  assert.equal(initials('Grace Brewster Hopper'), 'GH');
  assert.equal(initials('  ming   na  '), 'MN');
});

test('initials: never splits a multi-code-point character', () => {
  assert.equal(initials('🦊 Fox'), '🦊F');
  assert.equal(initials('👩‍💻 dev'), '👩‍💻D');
  assert.equal(initials('Zoë Émile'), 'ZÉ');
});

test('initials: empty or blank input gives an empty string', () => {
  assert.equal(initials(''), '');
  assert.equal(initials('   '), '');
});

test('avatarHue: every slot gets a distinct hue in [0, 360)', () => {
  const hues = Array.from({ length: AVATAR_COUNT }, (_, i) => avatarHue(i));
  assert.equal(new Set(hues).size, AVATAR_COUNT);
  assert.ok(hues.every((h) => h >= 0 && h < 360));
});

test('avatarHue: out-of-range input wraps instead of producing NaN or negatives', () => {
  assert.equal(avatarHue(AVATAR_COUNT), avatarHue(0));
  assert.equal(avatarHue(-1), avatarHue(AVATAR_COUNT - 1));
  assert.equal(avatarHue(2.7), avatarHue(2));
});
