import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BENCH_SIZE,
  benchEm,
  benchExtent,
  benchParts,
  type Span,
} from '../../../../../features/game/utils/benchBox.ts';
import { Z, type Shot } from '../../../../../features/game/utils/camera.ts';
import { labelScale } from '../../../../../features/game/utils/fitting.ts';
import { framingFor } from '../../../../../features/game/utils/framing.ts';
import { seatGap, seatMap } from '../../../../../features/game/utils/seats.ts';
import { SCREENS, boxOf, onScreen, viewportOf } from '../../../../helpers/screens.ts';
import { newGame, view } from '../../../../helpers/views.ts';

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
  assert.ok(
    benchEm('portrait', phone, 100, 20, false) < benchEm('portrait', phone, 100, 80, false),
  );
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

test('benchParts: the office sign floats centred over the head, above the raised ballot', () => {
  const box = { width: 320, height: 637 };
  for (const you of [false, true]) {
    const { em, h, sign, ballot } = benchParts('portrait', box, 12, { y: 50, you });
    assert.equal(sign.left, -sign.right, 'centred');
    assert.ok(sign.bottom < -h / 2 + 1.15 * em, 'its foot above a bare head');
    assert.ok(sign.bottom <= ballot.top, 'clear of its own raised ballot');
  }
  const others = benchParts('portrait', box, 12, { y: 50, you: false });
  const yours = benchParts('portrait', box, 12, { y: 50, you: true });
  assert.equal(yours.sign.right, others.sign.right, 'the same size on your bench');
});

test('benchExtent: reaches over the sign on a small bench, so the camera keeps it whole', () => {
  const small = { width: 300, height: 400 };
  const parts = benchParts('portrait', small, 12, { y: 20, you: false });
  const reach = benchExtent('portrait', small, 12, { y: 20, you: false, badge: false });
  assert.ok(-parts.sign.top > parts.h / 2, 'the sign rises past the tile');
  assert.equal(reach.top, -parts.sign.top);
  assert.ok(reach.left >= parts.sign.right && reach.right >= parts.sign.right);
  assert.ok(reach.right >= parts.ballot.right);
});

const overlaps = (a: Span, b: Span) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('signs: never on a raised ballot or a neighbour’s nameplate, every screen, 5 to 10 players', () => {
  const wide: Shot = {
    key: 'k',
    target: { kind: 'wide' },
    zoom: Z.wide,
    drift: false,
    grade: 'none',
    fromMoment: false,
    keep: [],
  };
  for (const screen of SCREENS) {
    for (const n of [5, 6, 7, 8, 9, 10]) {
      const o = screen.orientation;
      const seats = seatMap(view(newGame(n), 'a').players, 'a', o);
      const f = framingFor(wide, seats, viewportOf(screen, 0));
      const box = boxOf(screen);
      const k = labelScale(f.z);
      const benches = [...seats].map(([id, at], i) => {
        const parts = benchParts(o, box, seatGap(n, o), { y: at.y, you: i === 0 });
        const x = (onScreen(at.x, f.x, f.z, 1, f.focus.x) / 100) * box.width;
        const y = (onScreen(at.y, f.y, f.z, 1, f.focus.y) / 100) * box.height;
        const place = (s: Span): Span => ({
          left: x + k * s.left,
          right: x + k * s.right,
          top: y + k * s.top,
          bottom: y + k * s.bottom,
        });
        return {
          id,
          sign: place(parts.sign),
          ballot: place(parts.ballot),
          plate: place(parts.plate),
        };
      });
      for (const a of benches) {
        for (const b of benches) {
          const at = `${screen.label}, ${n} players: ${a.id}'s sign`;
          assert.ok(!overlaps(a.sign, b.ballot), `${at} on ${b.id}'s ballot`);
          if (a !== b) assert.ok(!overlaps(a.sign, b.plate), `${at} on ${b.id}'s nameplate`);
        }
      }
    }
  }
});
