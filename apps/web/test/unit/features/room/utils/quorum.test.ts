import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_PLAYERS, type LobbySeat } from '@secret-hitler/core';
import { quorumStatus } from '../../../../../features/room/utils/quorum.ts';
import { roomView } from '../../../../helpers/views.ts';

const seats = (n: number): LobbySeat[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i, connected: true }));

test('quorumStatus: counts down to the minimum', () => {
  assert.equal(quorumStatus(roomView({ seats: seats(2) })), `Need ${MIN_PLAYERS - 2} more`);
  assert.equal(quorumStatus(roomView({ seats: seats(MIN_PLAYERS - 1) })), 'Need 1 more');
});

test('quorumStatus: at quorum, the head count', () => {
  assert.equal(quorumStatus(roomView({ seats: seats(MIN_PLAYERS) })), `${MIN_PLAYERS} players in`);
  assert.equal(
    quorumStatus(roomView({ seats: seats(MIN_PLAYERS + 2) })),
    `${MIN_PLAYERS + 2} players in`,
  );
});
