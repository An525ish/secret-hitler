import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaPath,
  linePath,
  nearest,
  niceMax,
  rebucket,
  segments,
  timeTicks,
  type Frame,
} from '../../../../../features/admin/utils/chart.ts';

const HOUR = 3_600_000;
const frame: Frame = { from: 0, to: 100, width: 200, height: 50, max: 10 };

test('niceMax: rounds up to 1, 2 or 5 times a power of ten, never below 1', () => {
  assert.equal(niceMax(0), 1);
  assert.equal(niceMax(0.4), 1);
  assert.equal(niceMax(1), 1);
  assert.equal(niceMax(3), 5);
  assert.equal(niceMax(7), 10);
  assert.equal(niceMax(11), 20);
  assert.equal(niceMax(240), 500);
});

test('segments: a missing bucket breaks the line, so downtime shows as a gap', () => {
  const points = [{ t: 0 }, { t: 10 }, { t: 20 }, { t: 50 }, { t: 60 }];
  assert.deepEqual(segments(points, 10), [
    [{ t: 0 }, { t: 10 }, { t: 20 }],
    [{ t: 50 }, { t: 60 }],
  ]);
  assert.deepEqual(segments([], 10), []);
});

test('linePath: maps time to x and value to y, zero at the bottom', () => {
  const run = [
    { t: 0, v: 0 },
    { t: 50, v: 5 },
    { t: 100, v: 10 },
  ];
  assert.equal(linePath(run, 'v', frame), 'M0 50L100 25L200 0');
});

test('linePath: a lone point is a dot, not nothing', () => {
  assert.equal(linePath([{ t: 50, v: 5 }], 'v', frame), 'M100 25h0');
});

test('areaPath: closes the line down to the baseline', () => {
  const run = [
    { t: 0, v: 10 },
    { t: 100, v: 10 },
  ];
  assert.equal(areaPath(run, 'v', frame), 'M0 0L200 0L200 50L0 50Z');
});

test('rebucket: sums counters into wider buckets, empty buckets are zero', () => {
  const points = [
    { t: 0, a: 1, b: 0 },
    { t: 5, a: 2, b: 1 },
    { t: 25, a: 4, b: 3 },
  ];
  assert.deepEqual(rebucket(points, ['a', 'b'], 0, 30, 10), [
    { t: 0, a: 3, b: 1 },
    { t: 10, a: 0, b: 0 },
    { t: 20, a: 4, b: 3 },
  ]);
});

test('rebucket: points outside the range are dropped', () => {
  assert.deepEqual(
    rebucket(
      [
        { t: -5, a: 9 },
        { t: 40, a: 9 },
      ],
      ['a'],
      0,
      20,
      10,
    ),
    [
      { t: 0, a: 0 },
      { t: 10, a: 0 },
    ],
  );
});

test('timeTicks: every step on the local clock inside the range', () => {
  const from = new Date(2026, 11, 12, 1, 30).getTime();
  const ticks = timeTicks(from, from + 24 * HOUR, 6);
  assert.deepEqual(
    ticks.map((t) => new Date(t).getHours()),
    [6, 12, 18, 0],
  );
  assert.ok(ticks.every((t) => new Date(t).getMinutes() === 0));
});

test('timeTicks: a day step lands on midnight', () => {
  const from = new Date(2026, 11, 5, 15).getTime();
  const ticks = timeTicks(from, from + 7 * 24 * HOUR, 24);
  assert.equal(ticks.length, 7);
  assert.ok(ticks.every((t) => new Date(t).getHours() === 0));
});

test('nearest: the point closest in time, or null when there is none', () => {
  const points = [{ t: 0 }, { t: 10 }, { t: 30 }];
  assert.deepEqual(nearest(points, 4), { t: 0 });
  assert.deepEqual(nearest(points, 6), { t: 10 });
  assert.deepEqual(nearest(points, 99), { t: 30 });
  assert.equal(nearest([], 5), null);
});
