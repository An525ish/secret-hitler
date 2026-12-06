import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, type LobbySeat } from '@secret-hitler/core';
import { benchSeats, lobbyBenches } from '../../../../../features/room/utils/lobbyBenches.ts';
import { roomView } from '../../../../helpers/views.ts';

const seat = (id: string, avatar: number, connected = true): LobbySeat => ({
  id,
  name: id.toUpperCase(),
  avatar,
  connected,
});

test('lobbyBenches: one bench for every other seat a full room holds', () => {
  assert.equal(lobbyBenches(roomView({ seats: [seat('a', 0)] })).length, MAX_PLAYERS - 1);
});

test('lobbyBenches: everyone but you, in join order, then empty benches', () => {
  const room = roomView({ youId: 'b', seats: [seat('a', 4), seat('b', 2), seat('c', 7)] });
  const [first, second, ...rest] = lobbyBenches(room);
  assert.deepEqual(first, { avatar: 4, name: 'A', away: false });
  assert.deepEqual(second, { avatar: 7, name: 'C', away: false });
  assert.ok(rest.every((bench) => bench === null));
});

test('lobbyBenches: before the room arrives, a full set of empty benches', () => {
  const benches = lobbyBenches(null);
  assert.equal(benches.length, MAX_PLAYERS - 1);
  assert.ok(benches.every((bench) => bench === null));
});

test('benchSeats: the seats on the benches, in bench order, so tags line up with them', () => {
  const room = roomView({ youId: 'b', seats: [seat('a', 4), seat('b', 2), seat('c', 7)] });
  assert.deepEqual(
    benchSeats(room).map((s) => s.id),
    ['a', 'c'],
  );
  assert.deepEqual(benchSeats(null), []);
});

test('lobbyBenches: a disconnected player sits dimmed', () => {
  const room = roomView({ seats: [seat('a', 0), seat('b', 1, false)] });
  assert.equal(lobbyBenches(room)[0]?.away, true);
});
