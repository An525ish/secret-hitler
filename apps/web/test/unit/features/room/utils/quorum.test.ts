import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_PLAYERS, type LobbySeat } from '@secret-hitler/core';
import { quorumLine } from '../../../../../features/room/utils/quorum.ts';
import { roomView } from '../../../../helpers/views.ts';

const seats = (n: number): LobbySeat[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i, connected: true }));

test('quorumLine: counts down to the minimum, singular for the last one', () => {
  assert.equal(
    quorumLine(roomView({ seats: seats(2) })),
    `Need ${MIN_PLAYERS - 2} more players to start.`,
  );
  assert.equal(
    quorumLine(roomView({ seats: seats(MIN_PLAYERS - 1) })),
    'Need 1 more player to start.',
  );
});

test('quorumLine: at quorum the host is asked, guests are told', () => {
  const room = roomView({ youId: 'p0', hostId: 'p0', seats: seats(MIN_PLAYERS) });
  assert.equal(quorumLine(room), `${MIN_PLAYERS} players. Everyone in?`);
  assert.equal(quorumLine({ ...room, youId: 'p1' }), `${MIN_PLAYERS} players in.`);
});
