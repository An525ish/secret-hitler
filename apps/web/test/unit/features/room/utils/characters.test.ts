import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { LobbySeat } from '@secret-hitler/core';
import {
  holderOf,
  reassignedNotice,
  takenCharacters,
} from '../../../../../features/room/utils/characters.ts';
import { roomView } from '../../../../helpers/views.ts';

const seat = (id: string, name: string, avatar: number): LobbySeat => ({
  id,
  name,
  avatar,
  connected: true,
});

const room = (youAvatar = 2) =>
  roomView({
    youId: 'you',
    seats: [seat('ben', 'Ben', 1), seat('you', 'Sam', youAvatar), seat('cy', 'Cy', 4)],
  });

test('takenCharacters: every other seat, by character, with its holder', () => {
  assert.deepEqual(
    [...takenCharacters(room())],
    [
      [1, 'Ben'],
      [4, 'Cy'],
    ],
  );
});

test('holderOf: someone else, never you', () => {
  assert.equal(holderOf(room(), 4), 'Cy');
  assert.equal(holderOf(room(), 2), null);
  assert.equal(holderOf(null, 4), null);
});

test('reassignedNotice: names who had it and what you got', () => {
  assert.equal(
    reassignedNotice(room(), { from: 1, to: 2 }),
    "Ben had the fedora, so you're the cloche hat. Tap your seat to change.",
  );
});

test('reassignedNotice: gone once you pick another, the holder leaves, or nothing was swapped', () => {
  assert.equal(reassignedNotice(room(7), { from: 1, to: 2 }), null);
  assert.equal(reassignedNotice(room(), { from: 9, to: 2 }), null);
  assert.equal(reassignedNotice(room(), null), null);
});

test('reassignedNotice: no em dashes in UI copy', () => {
  assert.ok(!reassignedNotice(room(), { from: 1, to: 2 })!.includes('—'));
});
