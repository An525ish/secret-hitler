import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AdminLive } from '@secret-hitler/core';
import { createMetrics, SAMPLE_EVERY_MS, WINDOW_MS } from '../../../src/services/metrics.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const START = Date.UTC(2026, 11, 1);

const live = (n = 1): AdminLive => ({ sockets: n, seated: n, connected: n, rooms: n, games: 0 });

function clock(t = START) {
  const c = { t, now: () => c.t, tick: (ms = SAMPLE_EVERY_MS) => (c.t += ms) };
  return c;
}

test('counters land in the next sample, then start again from zero', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  metrics.roomCreated();
  metrics.roomCreated();
  metrics.gameStarted();
  metrics.gameFinished('hitlerElected');
  c.tick();
  metrics.sample(live(3), 40, 2);
  c.tick();
  metrics.sample(live(3), 40, 2);

  const [first, second] = metrics.snapshot().samples;
  assert.deepEqual(
    [first?.roomsCreated, first?.gamesStarted, first?.gamesFinished, first?.sockets],
    [2, 1, 1, 3],
  );
  assert.deepEqual([second?.roomsCreated, second?.gamesStarted, second?.gamesFinished], [0, 0, 0]);
  assert.deepEqual(metrics.snapshot().outcomes, [{ t: START, reason: 'hitlerElected' }]);
});

test('the window keeps 7 days: older samples and outcomes drop out', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  metrics.gameFinished('liberalPolicies');
  metrics.sample(live(), 40, 2);
  c.tick(WINDOW_MS + MINUTE);
  metrics.sample(live(), 40, 2);

  const { samples, outcomes } = metrics.snapshot();
  assert.equal(samples.length, 1);
  assert.equal(samples[0]?.t, c.t);
  assert.deepEqual(outcomes, []);
});

test('three weeks of minute samples still hold one week: the window never grows', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  for (let i = 0; i < 3 * (WINDOW_MS / SAMPLE_EVERY_MS); i++) {
    metrics.gameFinished('fascistPolicies');
    c.tick();
    metrics.sample(live(2_000), 512, 12);
  }
  const { samples, outcomes } = metrics.snapshot();
  assert.ok(samples.length <= WINDOW_MS / SAMPLE_EVERY_MS + 1, `${samples.length} samples`);
  assert.ok(outcomes.length <= WINDOW_MS / SAMPLE_EVERY_MS + 1, `${outcomes.length} outcomes`);
});

test('a loaded snapshot is trimmed to the window, so an old file never comes back whole', () => {
  const c = clock(START + 30 * DAY);
  const old = { t: START, sockets: 1, seated: 1, connected: 1, rooms: 1, games: 0 };
  const sample = { ...old, roomsCreated: 0, gamesStarted: 0, gamesFinished: 0, heapMb: 1 };
  const metrics = createMetrics(
    {
      samples: [{ ...sample, eventLoopP99Ms: 1 }],
      outcomes: [{ t: START, reason: 'hitlerExecuted' }],
    },
    c.now,
  );
  assert.deepEqual(metrics.snapshot(), { samples: [], outcomes: [] });
});

test('24h history: 5-minute buckets with the peak of each live count and the total of each counter', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  metrics.sample(live(9), 40, 2); // more than a day before the end: left out
  c.tick(DAY);
  for (const n of [2, 7, 4]) {
    metrics.roomCreated();
    c.tick();
    metrics.sample(live(n), 40, 2);
  }
  metrics.gameFinished('hitlerExecuted');

  const history = metrics.history('24h');
  assert.equal(history.bucketMs, 5 * MINUTE);
  assert.equal(history.to, c.t);
  assert.equal(history.from, c.t - DAY);
  assert.equal(history.points.length, 1);
  assert.equal(history.points[0]?.sockets, 7);
  assert.equal(history.points[0]?.roomsCreated, 3);
  assert.equal(history.points[0]!.t % (5 * MINUTE), 0);
  assert.deepEqual(history.outcomes, {
    liberalPolicies: 0,
    hitlerExecuted: 1,
    fascistPolicies: 0,
    hitlerElected: 0,
  });
});

test('7d history uses 30-minute buckets and counts outcomes across the whole week', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  metrics.gameFinished('liberalPolicies');
  metrics.sample(live(), 40, 2);
  c.tick(3 * DAY);
  metrics.gameFinished('fascistPolicies');
  metrics.sample(live(), 40, 2);

  const history = metrics.history('7d');
  assert.equal(history.bucketMs, 30 * MINUTE);
  assert.equal(history.points.length, 2);
  assert.equal(history.outcomes.liberalPolicies, 1);
  assert.equal(history.outcomes.fascistPolicies, 1);
  assert.equal(metrics.history('24h').outcomes.liberalPolicies, 0);
});

test('last 24 hours of totals include the minute not sampled yet', () => {
  const c = clock();
  const metrics = createMetrics(undefined, c.now);
  metrics.gameStarted();
  c.tick();
  metrics.sample(live(), 40, 2);
  metrics.gameStarted();
  metrics.roomCreated();
  assert.deepEqual(metrics.last24h(), { roomsCreated: 1, gamesStarted: 2, gamesFinished: 0 });
});
