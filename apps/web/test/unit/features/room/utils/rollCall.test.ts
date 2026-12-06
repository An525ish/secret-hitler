import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, type LobbySeat } from '@secret-hitler/core';
import { openSeats, rollCall } from '../../../../../features/room/utils/rollCall.ts';
import { roomView } from '../../../../helpers/views.ts';

const seats = (n: number): LobbySeat[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i, connected: true }));

test('rollCall: you first, then everyone else in join order', () => {
  const room = roomView({ youId: 'p2', seats: seats(4) });
  assert.deepEqual(
    rollCall(room).map((seat) => seat.id),
    ['p2', 'p0', 'p1', 'p3'],
  );
});

test('rollCall: join order as is when you are not seated', () => {
  const room = roomView({ youId: 'nobody', seats: seats(3) });
  assert.deepEqual(
    rollCall(room).map((seat) => seat.id),
    ['p0', 'p1', 'p2'],
  );
});

test('openSeats: numbers every empty seat after the players', () => {
  assert.deepEqual(openSeats(roomView({ seats: seats(MAX_PLAYERS - 3) })), [
    MAX_PLAYERS - 2,
    MAX_PLAYERS - 1,
    MAX_PLAYERS,
  ]);
});

test('openSeats: none once the room is full', () => {
  assert.deepEqual(openSeats(roomView({ seats: seats(MAX_PLAYERS) })), []);
});
