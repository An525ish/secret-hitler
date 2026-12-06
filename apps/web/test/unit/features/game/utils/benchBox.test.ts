import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BENCH_SIZE,
  benchEm,
  benchExtent,
} from '../../../../../features/game/utils/benchBox.ts';

const CSS = readFileSync(
  new URL('../../../../../shared/styles/assembly-stage.css', import.meta.url),
  'utf8',
);

test('BENCH_SIZE: matches --bench in bench-tile, portrait then landscape', () => {
  const sizes = [
    ...CSS.matchAll(
      /--bench: clamp\(([\d.]+)rem, min\(([\d.]+)cqw, ([\d.]+)cqh, var\(--gap\) \* ([\d.]+)cqmin\), ([\d.]+)rem\)/g,
    ),
  ].map(([, min, cw, ch, gap, max]) => ({
    cw: Number(cw) / 100,
    ch: Number(ch) / 100,
    gap: Number(gap),
    min: Number(min) * 16,
    max: Number(max) * 16,
  }));
  assert.deepEqual(sizes, [BENCH_SIZE.portrait, BENCH_SIZE.landscape]);
});

test('benchEm: the smallest of width, height and spacing, clamped, shrunk with depth', () => {
  const phone = { width: 320, height: 637 };
  const { cw, min, max } = BENCH_SIZE.portrait;
  assert.equal(benchEm('portrait', phone, 100, 80, false), (cw * 320 * 1) / 5);
  assert.equal(benchEm('portrait', phone, 100, 80, true), (cw * 320 * 1 * 1.35) / 5);
  assert.ok(benchEm('portrait', phone, 100, 20, false) < benchEm('portrait', phone, 100, 80, false));
  assert.equal(benchEm('portrait', { width: 100, height: 100 }, 100, 80, false), (min * 1) / 5);
  assert.equal(benchEm('portrait', { width: 4000, height: 4000 }, 100, 80, false), (max * 1) / 5);
});

test('benchExtent: the role badge hangs under the tile and widens it at game over', () => {
  const box = { width: 320, height: 637 };
  const bench = { y: 50, you: false };
  const plain = benchExtent('portrait', box, 12, { ...bench, badge: false });
  const badged = benchExtent('portrait', box, 12, { ...bench, badge: true });
  assert.ok(badged.bottom > plain.bottom);
  assert.ok(badged.left >= 41 && badged.right >= 41);
  assert.equal(badged.top, plain.top);
  const yours = benchExtent('portrait', box, 12, { ...bench, you: true, badge: false });
  assert.ok(yours.top > plain.top && yours.bottom > plain.bottom);
});
