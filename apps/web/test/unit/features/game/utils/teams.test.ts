import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Role } from '@secret-hitler/core';
import { teamsOf } from '../../../../../features/game/utils/teams.ts';

const seat = (id: string, role: Role | null) => ({ id, role });

test('teamsOf: Hitler leads the Fascists, everyone else keeps seat order', () => {
  const players = [
    seat('a', 'liberal'),
    seat('b', 'fascist'),
    seat('c', 'liberal'),
    seat('d', 'hitler'),
    seat('e', 'liberal'),
    seat('f', 'fascist'),
  ];
  const { fascist, liberal } = teamsOf(players);
  assert.deepEqual(
    fascist.map((p) => p.id),
    ['d', 'b', 'f'],
  );
  assert.deepEqual(
    liberal.map((p) => p.id),
    ['a', 'c', 'e'],
  );
});

test('teamsOf: a hidden role joins neither side', () => {
  const { fascist, liberal } = teamsOf([
    seat('a', null),
    seat('b', 'hitler'),
    seat('c', 'liberal'),
  ]);
  assert.deepEqual(
    [...fascist, ...liberal].map((p) => p.id),
    ['b', 'c'],
  );
});
