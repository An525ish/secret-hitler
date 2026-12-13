import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, type LobbySeat } from '@secret-hitler/core';
import { noticeChamber, type Notice } from '../../../../../features/room/utils/noticeChamber.ts';
import { roomView } from '../../../../helpers/views.ts';

const you = { avatar: 3, name: 'Ada' };
const seat = (id: string, avatar: number): LobbySeat => ({
  id,
  name: id.toUpperCase(),
  avatar,
  connected: true,
});
const room = roomView({ youId: 'b', seats: [seat('a', 4), seat('b', 3), seat('c', 7)] });

test('noticeChamber: one bench for every other seat a full room holds, whatever the notice', () => {
  const notices: Notice[] = [
    { kind: 'connecting' },
    { kind: 'closed', reason: 'kicked' },
    { kind: 'closed', reason: 'openedElsewhere' },
    { kind: 'refused', error: 'roomFull' },
    { kind: 'refused', error: 'timeout' },
  ];
  for (const notice of notices) {
    assert.equal(noticeChamber(notice, you, room).benches.length, MAX_PLAYERS - 1);
  }
});

test('noticeChamber: connecting reads nothing persisted, so the room stands empty and dark', () => {
  const { benches, seat, lit } = noticeChamber({ kind: 'connecting' }, null);
  assert.ok(benches.every((bench) => bench === null));
  assert.equal(seat.avatar, null);
  assert.equal(lit, false);
});

test('noticeChamber: a room that is gone has every bench and your seat empty', () => {
  const gone: Notice[] = [
    { kind: 'refused', error: 'roomNotFound' },
    { kind: 'closed', reason: 'serverRestart' },
    { kind: 'closed', reason: 'closedByAdmin' },
  ];
  for (const notice of gone) {
    const { benches, seat, lit } = noticeChamber(notice, you, room);
    assert.ok(benches.every((bench) => bench === null));
    assert.equal(seat.avatar, null);
    assert.equal(lit, false);
  }
});

test('noticeChamber: a full room has every bench taken, none by your character, and no seat for you', () => {
  const { benches, seat, lit } = noticeChamber({ kind: 'refused', error: 'roomFull' }, you);
  assert.ok(benches.every((bench) => bench !== null && bench.avatar !== you.avatar));
  assert.equal(seat.avatar, null);
  assert.equal(lit, true);
});

test('noticeChamber: a running game fills the benches and keeps you at your desk', () => {
  const { benches, seat, lit } = noticeChamber({ kind: 'refused', error: 'gameInProgress' }, you);
  assert.ok(benches.every((bench) => bench !== null));
  assert.deepEqual(seat, you);
  assert.equal(lit, true);
});

test('noticeChamber: a kick empties your desk and leaves the others where they sat', () => {
  const { benches, seat } = noticeChamber({ kind: 'closed', reason: 'kicked' }, you, room);
  assert.equal(seat.avatar, null);
  assert.deepEqual(
    benches.slice(0, 2).map((bench) => bench?.name),
    ['A', 'C'],
  );
  assert.ok(benches.slice(2).every((bench) => bench === null));
});

test('noticeChamber: another tab keeps you at your desk with your name plate', () => {
  const { seat } = noticeChamber({ kind: 'closed', reason: 'openedElsewhere' }, you, room);
  assert.deepEqual(seat, you);
});

test('noticeChamber: anything you can fix keeps you at your desk in the dim room', () => {
  for (const error of ['nameTaken', 'avatarTaken', 'timeout', 'internal'] as const) {
    const { benches, seat, lit } = noticeChamber({ kind: 'refused', error }, you);
    assert.deepEqual(seat, you, error);
    assert.ok(benches.every((bench) => bench === null));
    assert.equal(lit, false);
  }
});

test('noticeChamber: a blank name still gets a plate', () => {
  const { seat } = noticeChamber({ kind: 'refused', error: 'timeout' }, { avatar: 1, name: '' });
  assert.equal(seat.name, 'Your seat');
});
