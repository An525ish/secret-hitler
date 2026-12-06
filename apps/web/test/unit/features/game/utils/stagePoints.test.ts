import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CENTER,
  PILES,
  seatMap,
  type Orientation,
  type Point,
} from '../../../../../features/game/utils/seats.ts';
import {
  cardPoint,
  fanStep,
  offset,
  spotlightPoint,
} from '../../../../../features/game/utils/stagePoints.ts';
import type { TableCard } from '../../../../../features/game/utils/tableCards.ts';

const ORIENTATIONS: Orientation[] = ['portrait', 'landscape'];
const players = (n: number) => [...'abcdefghij'].slice(0, n).map((id) => ({ id }));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

test('spotlightPoint: just in front of the bench, toward the floor centre', () => {
  for (const o of ORIENTATIONS) {
    for (const seat of seatMap(players(10), 'a', o).values()) {
      const at = spotlightPoint(seat, o);
      assert.ok(distance(at, CENTER) < distance(seat, CENTER));
      assert.ok(distance(at, seat) < 5, `${o}: ${JSON.stringify([seat, at])}`);
    }
  }
});

const peek: TableCard[] = [0, 1, 2].map((slot) => ({
  key: `c${slot}`,
  spot: { kind: 'deck', id: 'c', slot },
}));

test('cardPoint: the peek lifts three backs off the deck toward the President, fanned', () => {
  for (const o of ORIENTATIONS) {
    const seats = seatMap(players(7), 'a', o);
    const president = seats.get('c')!;
    const points = peek.map((card) => cardPoint(card.spot, fanStep(card, peek), seats, o)!);
    for (const { at, from } of points) {
      assert.deepEqual(from, PILES[o].deck);
      assert.ok(distance(at, president) < distance(PILES[o].deck, president), o);
    }
    assert.deepEqual(
      peek.map((card) => fanStep(card, peek)),
      [-1, 0, 1],
    );
    assert.ok(distance(points[0]!.at, points[2]!.at) > distance(points[0]!.at, points[1]!.at));
  }
});

test('cardPoint: a discard flies from the bench it came off into the discard tray', () => {
  for (const o of ORIENTATIONS) {
    const seats = seatMap(players(5), 'a', o);
    const spot = { kind: 'discard', from: 'd' } as const;
    assert.deepEqual(cardPoint(spot, 0, seats, o), { at: PILES[o].discard, from: seats.get('d') });
    assert.equal(cardPoint({ kind: 'discard', from: 'zz' }, 0, seats, o), null);
  }
});

test('offset: how far an object travels, per orientation', () => {
  const from = { portrait: { x: 40, y: 10 }, landscape: { x: 45, y: 12 } };
  const to = { portrait: { x: 50, y: 83 }, landscape: { x: 50, y: 81 } };
  assert.deepEqual(offset(from, to), {
    portrait: { x: -10, y: -73 },
    landscape: { x: -5, y: -69 },
  });
});
