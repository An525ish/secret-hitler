import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOSEUP_COVER,
  DRIFT,
  Z,
  coverFor,
  type Shot,
} from '../../../../../features/game/utils/camera.ts';
import { FOG_TOP, type Framing } from '../../../../../features/game/utils/framing.ts';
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
  targetsFor,
} from '../../../../helpers/framingCases.ts';
import {
  SCREENS,
  benchBoxes,
  boxOf,
  clearOfEdges,
  inFrame,
  rectBoxes,
  rowAtTop,
  touching,
  type Case,
  type PxBox,
} from '../../../../helpers/screens.ts';
import { focusOf, shotOf, tableOf } from '../../../../helpers/shots.ts';

/**
 * Your bench alone, with each other bench, and with any two (a vote's President and nominee,
 * you among them or not). The banner sits in the corner row, so no pair may leave a bench in it.
 */
function keeps(ids: string[]): string[][] {
  const [you, ...others] = ids;
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [you!, a, b]));
  return [[you!], ...others.map((o) => [you!, o]), ...pairs];
}

/** Every shot the camera takes in play on every screen, still and drifting, and game over. */
const ALL: Case[] = SCREENS.flatMap((screen) =>
  COUNTS.flatMap((n) => {
    const ids = [...tableOf(n, screen.orientation).keys()];
    const play = [...new Set(playCovers(screen))].flatMap((cover) =>
      keeps(ids).flatMap((keep) =>
        targetsFor(keep).flatMap(([target, zoom]) =>
          [false, true].map((drift) =>
            caseOf(screen, n, cover, shotOf(target, zoom, { keep, drift })),
          ),
        ),
      ),
    );
    const over = GAME_OVER.map((cover) =>
      caseOf(screen, n, cover, shotOf(CRANE, Z.wide, { keep: ['a'] }), true),
    );
    return [...play, ...over];
  }),
);

test('framingFor: no bench nor the rostrum is ever half under a rail or the corner row, unless faded', () => {
  for (const c of ALL) {
    const f = frame(c);
    const rostrum = f.rostrumCut ? [] : rectBoxes(c, f, drawn(c.screen));
    for (const b of [...benchBoxes(c, f).filter((k) => !f.cut?.includes(k.id)), ...rostrum]) {
      assert.ok(
        clearOfEdges(b, c.screen, c.viewport.cover),
        `${c.label}: ${b.id} at g=${b.g} straddles an edge`,
      );
    }
  }
});

test('framingFor: the bench the table waits on (the last kept; every one in a wide shot) shows whole', () => {
  for (const c of ALL.filter((k) => roomy(k.screen))) {
    const f = frame(c);
    assert.ok(f.z > Z.fit, `${c.label}: pulled out to the floor, z=${f.z}`);
    const all = c.shot.drift || c.viewport.badges || ['wide', 'crane'].includes(c.shot.target.kind);
    for (const b of benchBoxes(c, f).filter((k) => all || k.id === c.shot.keep.at(-1))) {
      assert.ok(
        inFrame(b, c.screen, c.viewport.cover),
        `${c.label}: ${b.id} at g=${b.g} is cut off`,
      );
      assert.ok(!f.cut?.includes(b.id), `${c.label}: ${b.id} faded out`);
    }
  }
});

/** Your vote on President `p` and nominee `q`, in the vote tray. */
const voteOn = (p: string, q: string, cover: number): [number, Shot] => [
  cover,
  shotOf(pair(p, q), Z.pairMax, { keep: [...new Set(['a', p, q])] }),
];

/** A vote on every pair, and discarding, enacting or peeking (your bench alone). */
test('framingFor: your turn never pulls out past the wide shot, and kept benches never touch', () => {
  for (const screen of SCREENS) {
    const turn = CLOSEUP_COVER[screen.tier].turn;
    const vote = coverFor('vote', screen.tier, 'voting', boxOf(screen).height);
    for (const n of COUNTS) {
      const ids = [...tableOf(n, screen.orientation).keys()];
      const wide = frame(caseOf(screen, n, 0, shotOf(WIDE, Z.wide))).z;
      const votes = ids.flatMap((p) => ids.filter((q) => q !== p).map((q) => voteOn(p, q, vote)));
      const mine = targetsFor(['a'])
        .slice(2)
        .map(([t, z]): [number, Shot] => [turn, shotOf(t, z, { keep: ['a'] })]);
      for (const [cover, shot] of [...mine, ...votes]) {
        const c = caseOf(screen, n, cover, shot);
        const f = frame(c);
        assert.ok(f.z >= wide - 1e-6, `${c.label}: z=${f.z} under the wide shot's ${wide}`);
        const shown = benchBoxes(c, f).filter(
          (b) => !f.cut?.includes(b.id) && inFrame(b, screen, cover),
        );
        assert.ok(!touching(shown, shot.keep), `${c.label}: two kept benches overlap`);
        if (!roomy(screen)) continue;
        assert.ok(
          shown.some((b) => b.id === shot.keep.at(-1)),
          `${c.label}: the nominee is cut`,
        );
      }
    }
  }
});

test('framingFor: the corner row never shows the fog past FOG_TOP', () => {
  for (const c of ALL) {
    const f = frame(c);
    for (const g of c.shot.drift ? [1, 1 + DRIFT] : [1]) {
      const row = rowAtTop(c.screen, f, g);
      assert.ok(row >= FOG_TOP - 1e-6, `${c.label}: row ${row.toFixed(1)} at the top`);
    }
  }
});

test('framingFor: never zooms past what the shot asks, unless kept benches touch or fog forces it', () => {
  for (const c of ALL.filter((k) => roomy(k.screen))) {
    const f = frame(c);
    const asked = c.shot.drift ? Z.wide : c.shot.zoom;
    if (f.z <= asked + 1e-9) continue;
    const there = benchBoxes(c, { ...f, z: asked });
    // Fog forces it when a kept bench's top at the box top shows the fog in the corner row.
    const lift = (b: PxBox) => ((c.screen.top - b.top) / boxOf(c.screen).height) * 100;
    const fogs = there.some(
      (b) =>
        c.shot.keep.includes(b.id) &&
        rowAtTop(c.screen, { ...f, z: asked, y: f.y + lift(b) }) < FOG_TOP,
    );
    assert.ok(touching(there, c.shot.keep) || fogs, `${c.label}: z=${f.z} over ${asked}`);
  }
});

test('framingFor: the focus hits its mark whenever that pan keeps every rule', () => {
  for (const c of ALL.filter(
    (k) => !k.shot.drift && !['wide', 'crane'].includes(k.shot.target.kind),
  )) {
    const f = frame(c);
    const { orientation, cover } = c.viewport;
    const aim = focusOf(c.shot.target, c.seats, orientation);
    assert.deepEqual(f.focus, aim, c.label);
    const visible = 100 * (1 - cover);
    const ideal: Framing = {
      ...f,
      x: -f.z * (aim.x - 50),
      y: visible / 2 - 50 - f.z * (aim.y - 50),
    };
    const ok = (b: PxBox) => !c.shot.keep.includes(b.id) || inFrame(b, c.screen, cover);
    const boxes = benchBoxes(c, ideal);
    if (
      rowAtTop(c.screen, ideal) < FOG_TOP ||
      !boxes.every((b) => clearOfEdges(b, c.screen, cover) && ok(b))
    )
      continue;
    assert.ok(near(f.x, ideal.x, 1e-6) && near(f.y, ideal.y, 1e-6), c.label);
  }
});
