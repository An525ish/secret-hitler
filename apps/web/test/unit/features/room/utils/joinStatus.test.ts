import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, MIN_PLAYERS, type PeekResult } from '@secret-hitler/core';
import { hostLine, joinStatus } from '../../../../../features/room/utils/joinStatus.ts';

const peek = (count: number, playing = false): PeekResult => ({
  code: 'LAGZ',
  playing,
  seats: Array.from({ length: count }, (_, i) => ({
    name: `P${i}`,
    avatar: i,
    host: i === 0,
  })),
});

test('joinStatus: before the first peek, open and checking', () => {
  assert.deepEqual(joinStatus(null), { line: 'Checking who’s here…', open: true });
});

test('joinStatus: counts who is seated and what it takes to start', () => {
  assert.equal(joinStatus(peek(1)).line, `1 seated. ${MIN_PLAYERS} needed to start.`);
  assert.equal(
    joinStatus(peek(MIN_PLAYERS - 1)).line,
    `${MIN_PLAYERS - 1} seated. You make ${MIN_PLAYERS}.`,
  );
  assert.equal(
    joinStatus(peek(MIN_PLAYERS)).line,
    `${MIN_PLAYERS} seated. Join before the game starts.`,
  );
  assert.ok(joinStatus(peek(MIN_PLAYERS)).open);
});

test('joinStatus: a running game or a full room closes the door, with the reason', () => {
  assert.deepEqual(joinStatus(peek(6, true)), {
    line: 'A game is running. Join when it ends.',
    open: false,
  });
  assert.deepEqual(joinStatus(peek(MAX_PLAYERS)), {
    line: `This room is full. ${MAX_PLAYERS} players max.`,
    open: false,
  });
});

test('hostLine: names the host, or asks for a name before the peek', () => {
  assert.equal(hostLine(peek(3)), 'P0 is hosting.');
  assert.equal(hostLine(null), 'Pick a name and take a seat.');
  assert.equal(hostLine(peek(0)), 'Pick a name and take a seat.');
});
