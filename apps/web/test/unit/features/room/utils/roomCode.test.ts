import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRoomCode } from '../../../../../features/room/utils/roomCode.ts';

test('normalizeRoomCode: uppercases a valid code string', () => {
  assert.equal(normalizeRoomCode('abcd'), 'ABCD');
  assert.equal(normalizeRoomCode('ABCD'), 'ABCD');
  assert.equal(normalizeRoomCode('xqzk'), 'XQZK');
});

test('normalizeRoomCode: returns null for undefined (useParams exit-transition)', () => {
  assert.equal(normalizeRoomCode(undefined), null);
});

test('normalizeRoomCode: returns null for null', () => {
  assert.equal(normalizeRoomCode(null), null);
});

test('normalizeRoomCode: returns null for empty string', () => {
  assert.equal(normalizeRoomCode(''), null);
});
