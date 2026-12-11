import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Z } from '../../../../../features/game/utils/camera.ts';
import { framingFor } from '../../../../../features/game/utils/framing.ts';
import { toward } from '../../../../../features/game/utils/seats.ts';
import {
  COUNTS,
  CRANE,
  GAME_OVER,
  WIDE,
  caseOf,
  drawn,
  frame,
  near,
  pair,
  playCovers,
  roomy,
  seat,
} from '../../../../helpers/framingCases.ts';
import {
  SCREENS,
  benchBoxes,
  boxOf,
  inFrame,
  rectBoxes,
  viewportOf,
} from '../../../../helpers/screens.ts';
import { shotOf, tableOf } from '../../../../helpers/shots.ts';

test('framingFor: a wide shot fills the box with every bench and the rostrum whole', () => {
  for (const screen of SCREENS) {
    for (const n of COUNTS) {
      const c = caseOf(screen, n, 0, shotOf(WIDE, Z.wide));
      const f = frame(c);
      const boxes = [...benchBoxes(c, f), ...rectBoxes(c, f, drawn(screen))];
      for (const b of boxes) assert.ok(inFrame(b, screen, 0), `${c.label}: ${b.id} cut off`);
      assert.ok(f.z <= Z.wide + 1e-9 && f.z >= 0.9, `${c.label}: z=${f.z}`);
      const width = Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left));
      const height = Math.max(...boxes.map((b) => b.bottom)) - Math.min(...boxes.map((b) => b.top));
      const box = boxOf(screen);
      const tight =
        near(f.z, Z.wide, 1e-9) || near(width, box.width, 0.5) || near(height, box.height, 0.5);
      assert.ok(tight, `${c.label}: z=${f.z} leaves room to spare`);
    }
  }
});

test('framingFor: a wide shot keeps the chamber midline centred on landscape', () => {
  for (const screen of SCREENS.filter((s) => s.orientation === 'landscape')) {
    for (const n of COUNTS) {
      const c = caseOf(screen, n, 0, shotOf(WIDE, Z.wide));
      const f = frame(c);
      // An odd arm used to pull 6-player landscape ~9% sideways; the lamp must stay put.
      assert.ok(Math.abs(f.x) < 1, `${c.label}: pan x=${f.x} dragged the table off centre`);
    }
  }
});

test('framingFor: in a wide shot no bench nor its sign covers the rostrum', () => {
  for (const screen of SCREENS) {
    for (const n of COUNTS) {
      for (const president of ['a', 'f']) {
        const c = caseOf(screen, n, 0, shotOf(WIDE, Z.wide, { keep: [president] }));
        const f = frame(c);
        const [rostrum] = rectBoxes(c, f, drawn(screen));
        assert.ok(!f.rostrumCut, `${c.label}: the rostrum fades`);
        for (const b of benchBoxes(c, f)) {
          const apart =
            b.right <= rostrum!.left ||
            b.left >= rostrum!.right ||
            b.bottom <= rostrum!.top ||
            b.top >= rostrum!.bottom;
          assert.ok(apart, `${c.label}: ${b.id} covers the rostrum`);
        }
      }
    }
  }
});

test('framingFor: game over shows every bench and its role badge whole above the replay', () => {
  for (const screen of SCREENS.filter(roomy)) {
    for (const n of COUNTS) {
      for (const cover of GAME_OVER) {
        const c = caseOf(screen, n, cover, shotOf(CRANE, Z.wide, { keep: ['a'] }), true);
        const f = frame(c);
        for (const b of benchBoxes(c, f)) {
          assert.ok(inFrame(b, screen, cover), `${c.label}: ${b.id} or its badge is cut off`);
        }
      }
    }
  }
});

test('framingFor: at game over the rostrum fades rather than sit under a bench', () => {
  for (const screen of SCREENS.filter(roomy)) {
    for (const n of COUNTS) {
      for (const cover of GAME_OVER) {
        const c = caseOf(screen, n, cover, shotOf(CRANE, Z.wide, { keep: ['a'] }), true);
        const f = frame(c);
        if (f.rostrumCut) continue;
        const [r] = rectBoxes(c, f, drawn(screen));
        for (const b of benchBoxes(c, f)) {
          const apart =
            b.right <= r!.left || b.left >= r!.right || b.bottom <= r!.top || b.top >= r!.bottom;
          assert.ok(apart, `${c.label}: ${b.id} covers the rostrum`);
        }
      }
    }
  }
});

test('framingFor: a bystander sees the whole chamber, drifting toward the actor', () => {
  for (const screen of SCREENS) {
    for (const n of COUNTS) {
      const seats = tableOf(n, screen.orientation);
      const president = [...seats.keys()][2]!;
      const c = caseOf(
        screen,
        n,
        0,
        shotOf(seat(president), Z.wide, { drift: true, keep: ['a', president] }),
      );
      const f = frame(c);
      assert.ok(f.z <= Z.wide + 1e-9, c.label);
      assert.deepEqual(f.focus, toward(seats.get(president)!, 0.2), c.label);
      for (const b of benchBoxes(c, f)) {
        assert.ok(inFrame(b, screen, 0), `${c.label}: ${b.id} at g=${b.g} is cut off`);
      }
    }
  }
});

test('framingFor: a seat or pair missing from the floor falls back to wide', () => {
  const screen = SCREENS[0]!;
  const seats = tableOf(5, screen.orientation);
  for (const cover of playCovers(screen)) {
    const viewport = viewportOf(screen, cover);
    const wide = framingFor(shotOf(WIDE, Z.wide), seats, viewport);
    assert.deepEqual(framingFor(shotOf(seat('zz'), Z.seat), seats, viewport), wide);
    assert.deepEqual(framingFor(shotOf(pair('a', 'zz'), Z.pairMax), seats, viewport), wide);
  }
});
