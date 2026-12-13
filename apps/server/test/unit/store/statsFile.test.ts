import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMetrics, SAMPLE_EVERY_MS, WINDOW_MS } from '../../../src/services/metrics.ts';
import { loadStats, saveStats } from '../../../src/store/statsFile.ts';
import { setLogSilent } from '../../../src/utils/logger.ts';

setLogSilent(true);

const dir = () => mkdtempSync(join(tmpdir(), 'sh-stats-'));
const live = { sockets: 3, seated: 3, connected: 2, rooms: 1, games: 1 };

test('what is saved loads back the same', async () => {
  let t = Date.UTC(2026, 11, 1);
  const metrics = createMetrics(undefined, () => t);
  metrics.roomCreated();
  metrics.gameFinished('hitlerElected');
  t += SAMPLE_EVERY_MS;
  metrics.sample(live, 41, 3);

  const path = join(dir(), 'nested', 'stats.json');
  await saveStats(path, metrics.snapshot());
  assert.deepEqual(loadStats(path), metrics.snapshot());
});

test('a missing, corrupt or foreign file starts empty instead of crashing the server', () => {
  const folder = dir();
  assert.equal(loadStats(join(folder, 'none.json')), null);

  const corrupt = join(folder, 'corrupt.json');
  writeFileSync(corrupt, '{"v":1,"s":[[1,2');
  assert.equal(loadStats(corrupt), null);

  const foreign = join(folder, 'foreign.json');
  writeFileSync(foreign, JSON.stringify({ v: 1, s: [['x']], o: [] }));
  assert.equal(loadStats(foreign), null);
});

test('saving leaves only the file: it is written aside and renamed into place', async () => {
  const folder = dir();
  await saveStats(join(folder, 'stats.json'), { samples: [], outcomes: [] });
  assert.deepEqual(readdirSync(folder), ['stats.json']);
});

test('a worst-case week (2,000 players, a game ending every minute) stays under 1 MB on disk', async () => {
  let t = Date.UTC(2026, 11, 1);
  const metrics = createMetrics(undefined, () => t);
  for (let i = 0; i < 2 * (WINDOW_MS / SAMPLE_EVERY_MS); i++) {
    metrics.roomCreated();
    metrics.gameStarted();
    metrics.gameFinished('fascistPolicies');
    t += SAMPLE_EVERY_MS;
    metrics.sample(
      { sockets: 2_000, seated: 2_000, connected: 1_999, rooms: 250, games: 200 },
      512,
      12,
    );
  }
  const path = join(dir(), 'stats.json');
  await saveStats(path, metrics.snapshot());
  const { size } = statSync(path);
  assert.ok(size < 1_000_000, `${size} bytes`);
});
