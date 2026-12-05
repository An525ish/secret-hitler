import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PILES,
  TABLE_RECT,
  seatGap,
  seatMap,
  seatPositions,
  toward,
  type Orientation,
  type Point,
} from '../../../../../features/game/utils/seats.ts';
import { newGame, view } from '../../../../helpers/views.ts';

const COUNTS = [5, 6, 7, 8, 9, 10];
const ORIENTATIONS: Orientation[] = ['portrait', 'landscape'];

/** Expected seats per side: portrait left / far end / right, landscape bottom / top / ends. */
const PORTRAIT_SIDES: Record<number, number[]> = {
  5: [2, 0, 2],
  6: [2, 1, 2],
  7: [3, 0, 3],
  8: [3, 1, 3],
  9: [4, 0, 4],
  10: [4, 1, 4],
};
const LANDSCAPE_SIDES: Record<number, number[]> = {
  5: [3, 2, 0],
  6: [3, 3, 0],
  7: [4, 3, 0],
  8: [3, 3, 2],
  9: [4, 3, 2],
  10: [4, 4, 2],
};

const countWhere = (points: Point[], f: (p: Point) => boolean) => points.filter(f).length;

/** Screen-clockwise angle from `from` to `p` around the centre, in [0, 360). y grows downward. */
function clockwise(from: Point, p: Point): number {
  const angle = (q: Point) => (Math.atan2(q.y - 50, q.x - 50) * 180) / Math.PI;
  return (((angle(p) - angle(from)) % 360) + 360) % 360;
}

for (const o of ORIENTATIONS) {
  test(`seatPositions(${o}): one point per player, all inside [0, 100]`, () => {
    for (const n of COUNTS) {
      const points = seatPositions(n, o);
      assert.equal(points.length, n);
      for (const { x, y } of points) {
        assert.ok(
          x >= 0 && x <= 100 && y >= 0 && y <= 100,
          `n=${n}: (${x}, ${y}) is off the stage`,
        );
      }
    }
  });

  test(`seatPositions(${o}): seats run clockwise from the viewer`, () => {
    for (const n of COUNTS) {
      const [viewer, ...rest] = seatPositions(n, o);
      let previous = 0;
      for (const [i, p] of rest.entries()) {
        const angle = clockwise(viewer, p);
        assert.ok(angle > previous, `n=${n}: seat ${i + 1} breaks clockwise order`);
        previous = angle;
      }
    }
  });

  test(`seatPositions(${o}): seats sit at least 12 apart`, () => {
    for (const n of COUNTS) {
      const points = seatPositions(n, o);
      const gaps = points.flatMap((a, i) =>
        points.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
      );
      assert.ok(Math.min(...gaps) >= 12, `n=${n}: two seats are ${Math.min(...gaps)} apart`);
    }
  });

  test(`seatPositions(${o}): RangeError outside 5 to 10 players`, () => {
    assert.throws(() => seatPositions(4, o), RangeError);
    assert.throws(() => seatPositions(11, o), RangeError);
  });
}

test('seatPositions(portrait): the viewer sits at the near end', () => {
  for (const n of COUNTS) assert.deepEqual(seatPositions(n, 'portrait')[0], { x: 50, y: 88 });
});

test('seatPositions(portrait): end seats leave room for a whole tile on a 320 × 568 stage', () => {
  // The tile is about 78 px of a 382 px stage there, so its centre needs 10.3 % to each edge.
  for (const n of COUNTS) {
    for (const { y } of seatPositions(n, 'portrait')) {
      assert.ok(y >= 12 && y <= 88, `n=${n}: a seat at y=${y} is clipped`);
    }
  }
});

test('seatPositions(landscape): the viewer sits mid bottom row', () => {
  for (const n of COUNTS) {
    const { x, y } = seatPositions(n, 'landscape')[0];
    assert.equal(y, 90);
    assert.ok(x >= 50 && x <= 59, `n=${n}: viewer at x=${x}`);
  }
});

test('seatPositions(portrait): seats split left side, far end, right side', () => {
  for (const n of COUNTS) {
    const points = seatPositions(n, 'portrait');
    const sides = [
      countWhere(points, (p) => p.x === 12),
      countWhere(points, (p) => p.x === 50 && p.y === 12),
      countWhere(points, (p) => p.x === 88),
    ];
    assert.deepEqual(sides, PORTRAIT_SIDES[n], `n=${n}`);
  }
});

test('seatPositions(landscape): seats split bottom row, top row, ends', () => {
  for (const n of COUNTS) {
    const points = seatPositions(n, 'landscape');
    const sides = [
      countWhere(points, (p) => p.y === 90),
      countWhere(points, (p) => p.y === 10),
      countWhere(points, (p) => p.x === 6 || p.x === 94),
    ];
    assert.deepEqual(sides, LANDSCAPE_SIDES[n], `n=${n}`);
  }
});

test('toward: t = 0 keeps the point, t = 1 reaches the centre', () => {
  for (const o of ORIENTATIONS) {
    for (const p of seatPositions(10, o)) {
      assert.deepEqual(toward(p, 0), p);
      assert.deepEqual(toward(p, 1), { x: 50, y: 50 });
    }
  }
  assert.deepEqual(toward({ x: 12, y: 76 }, 0.5), { x: 31, y: 63 });
});

test('seatMap: the anchor takes seat 0 and the others keep seat order', () => {
  for (const n of COUNTS) {
    const players = view(newGame(n), 'c').players;
    const ids = players.map((p) => p.id);
    const seats = seatMap(players, ids[2], 'portrait');
    assert.deepEqual([...seats.keys()], [...ids.slice(2), ...ids.slice(0, 2)]);
    assert.deepEqual([...seats.values()], seatPositions(n, 'portrait'));
  }
});

test('seatMap: with no anchor (table view) player 0 takes seat 0', () => {
  for (const n of COUNTS) {
    const players = view(newGame(n), 'table').players;
    const seats = seatMap(players, null, 'landscape');
    assert.deepEqual(
      [...seats.keys()],
      players.map((p) => p.id),
    );
    assert.deepEqual([...seats.values()], seatPositions(n, 'landscape'));
  }
});

test('TABLE_RECT: the table-wood insets, with every seat around it and none on it', () => {
  assert.deepEqual(TABLE_RECT, {
    portrait: { x: [30, 70], y: [18, 82] },
    landscape: { x: [18, 82], y: [30, 70] },
  });
  for (const o of ORIENTATIONS) {
    const [left, right] = TABLE_RECT[o].x;
    const [top, bottom] = TABLE_RECT[o].y;
    for (const n of COUNTS) {
      for (const { x, y } of seatPositions(n, o)) {
        const onTable = x > left && x < right && y > top && y < bottom;
        assert.ok(!onTable, `${o} n=${n}: seat (${x}, ${y}) is on the table`);
      }
    }
  }
});

test('PILES: deck, discard and lamp lie on the table', () => {
  for (const o of ORIENTATIONS) {
    const [left, right] = TABLE_RECT[o].x;
    const [top, bottom] = TABLE_RECT[o].y;
    for (const [name, p] of Object.entries(PILES[o])) {
      assert.ok(
        p.x > left && p.x < right && p.y > top && p.y < bottom,
        `${o} ${name} is off the table`,
      );
    }
  }
});

test('seatGap: the closest spacing between neighbours on one table side', () => {
  assert.equal(seatGap(5, 'portrait'), 52);
  assert.equal(seatGap(5, 'landscape'), 26);
  assert.ok(Math.abs(seatGap(10, 'portrait') - 52 / 3) < 1e-9);
  assert.ok(Math.abs(seatGap(10, 'landscape') - 52 / 3) < 1e-9);
  assert.equal(seatGap(8, 'landscape'), 26, 'end seats take two players off the rows');
});
