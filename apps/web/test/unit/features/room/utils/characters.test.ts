import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { LobbySeat } from '@secret-hitler/core';
import {
  holderOf,
  preferFreeAvatar,
  reassignedNotice,
  takenCharacters,
  takenFromPeek,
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

test('takenFromPeek: every seated character before you join', () => {
  assert.deepEqual(
    [
      ...takenFromPeek([
        { name: 'Ana', avatar: 4, host: true },
        { name: 'Ben', avatar: 0, host: false },
      ]),
    ],
    [
      [4, 'Ana'],
      [0, 'Ben'],
    ],
  );
});

test('preferFreeAvatar: keeps a free pick, else the first free index', () => {
  const taken = new Map([
    [0, 'Ana'],
    [4, 'Ben'],
  ]);
  assert.equal(preferFreeAvatar(2, taken), 2);
  assert.equal(preferFreeAvatar(4, taken), 1);
  assert.equal(preferFreeAvatar(0, taken), 1);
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
