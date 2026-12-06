import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOSEUP_COVER,
  DRIFT,
  Z,
  coverFor,
  type Shot,
  type ShotTarget,
} from '../../../../../features/game/utils/camera.ts';
import {
  FOG_TOP,
  framingFor,
  transitionFor,
  type Framing,
  type Transition,
} from '../../../../../features/game/utils/framing.ts';
import {
  CENTER,
  PILES,
  ROSTRUM,
  seatMap,
  toward,
  type Orientation,
  type Point,
} from '../../../../../features/game/utils/seats.ts';
import {
  SCREENS,
  benchBoxes,
  boxOf,
  clearOfEdges,
  inFrame,
  rectBoxes,
  rowAtTop,
  viewportOf,
  type Case,
  type Screen,
} from '../../../../helpers/screens.ts';
import { newGame, view } from '../../../../helpers/views.ts';

const COUNTS = [5, 6, 7, 8, 9, 10];
const GAME_OVER = Object.values(CLOSEUP_COVER).map((c) => c.gameOver);
/**
 * A landscape phone's box (787 × 196 px) is too short to keep the benches in `keep` whole and
 * still show no fog over the corner row: there the fog wins and benches leave the shot whole.
 */
const FOG_BOUND = new Set(['915 × 412']);
const roomy = (s: Screen) => !FOG_BOUND.has(s.label);

const WIDE: ShotTarget = { kind: 'wide' };
const CRANE: ShotTarget = { kind: 'crane' };
const DECK: ShotTarget = { kind: 'deck' };
const seat = (id: string): ShotTarget => ({ kind: 'seat', id });
const pair = (a: string, b: string): ShotTarget => ({ kind: 'pair', a, b });

const shotOf = (target: ShotTarget, zoom: number, extra: Partial<Shot> = {}): Shot => ({
  key: 'k',
  target,
  zoom,
  drift: false,
  grade: 'none',
  fromMoment: false,
  keep: [],
  ...extra,
});

/** Benches for `n` real players, with player 'a' (the viewer) on the front bench. */
const tableOf = (n: number, o: Orientation) => seatMap(view(newGame(n), 'a').players, 'a', o);

const near = (actual: number, expected: number, tolerance: number) =>
  Math.abs(actual - expected) <= tolerance;

/** The spec's focus point, worked out independently of the module. */
function focusOf(target: ShotTarget, seats: Map<string, Point>, o: Orientation): Point {
  if (target.kind === 'deck') return PILES[o].deck;
  if (target.kind === 'seat') return toward(seats.get(target.id)!, 0.2);
  if (target.kind === 'pair') {
    const a = seats.get(target.a)!;
    const b = seats.get(target.b)!;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return CENTER;
}

/** Your bench alone, with each other bench, and with each pair of neighbours. */
function keeps(ids: string[]): string[][] {
  const [you, ...others] = ids;
  const pairs = others.slice(0, -1).map((a, i) => [you!, a, others[i + 1]!]);
  return [[you!], ...others.map((o) => [you!, o]), ...pairs];
}

/** The targets a shot can aim at while `keep` must stay whole, at their `shotFor` zooms. */
function targetsFor(keep: string[]): [ShotTarget, number][] {
  const [you, a, b] = keep;
  if (!a) return [[WIDE, Z.wide], [CRANE, Z.wide], [DECK, Z.deck], [seat(you!), Z.seat]];
  return [[DECK, Z.deck], [seat(a), Z.seat], ...(b ? [[pair(a, b), Z.pairMax] as const] : [])];
}

const caseOf = (screen: Screen, n: number, cover: number, shot: Shot, badges = false): Case => ({
  label: `${screen.label} n=${n} cover=${cover.toFixed(3)} keep=${shot.keep} ${JSON.stringify(shot.target)}${shot.drift ? ' drift' : ''}${badges ? ' badges' : ''}`,
  screen,
  shot,
  seats: tableOf(n, screen.orientation),
  viewport: viewportOf(screen, cover, badges),
});

/** No tray, a turn's tray and the claims tray (risen on a short box) for the screen's tier. */
const playCovers = (s: Screen) => [
  0,
  CLOSEUP_COVER[s.tier].turn,
  coverFor('claims', s.tier, 'legislativePresident', boxOf(s).height),
];

/** Every shot the camera takes in play on every screen, still and drifting, and game over. */
const ALL: Case[] = SCREENS.flatMap((screen) =>
  COUNTS.flatMap((n) => {
    const ids = [...tableOf(n, screen.orientation).keys()];
    const play = playCovers(screen).flatMap((cover) =>
      keeps(ids).flatMap((keep) =>
        targetsFor(keep).flatMap(([target, zoom]) =>
          [false, true].map((drift) => caseOf(screen, n, cover, shotOf(target, zoom, { keep, drift }))),
        ),
      ),
    );
    const over = GAME_OVER.map((cover) =>
      caseOf(screen, n, cover, shotOf(CRANE, Z.wide, { keep: ['a'] }), true),
    );
    return [...play, ...over];
  }),
);

const frame = (c: Case) => framingFor(c.shot, c.seats, c.viewport);

test('framingFor: a wide shot fills the box with every bench and the rostrum whole', () => {
  for (const screen of SCREENS) {
    for (const n of COUNTS) {
      const c = caseOf(screen, n, 0, shotOf(WIDE, Z.wide));
      const f = frame(c);
      const boxes = [
        ...benchBoxes(c, f),
        ...rectBoxes(c, f, ROSTRUM[screen.orientation].bounds),
      ];
      for (const b of boxes) assert.ok(inFrame(b, screen, 0), `${c.label}: ${b.id} cut off`);
      assert.ok(f.z <= Z.wide + 1e-9 && f.z >= 0.9, `${c.label}: z=${f.z}`);
      const width = Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left));
      const height = Math.max(...boxes.map((b) => b.bottom)) - Math.min(...boxes.map((b) => b.top));
      const box = boxOf(screen);
      const tight = near(f.z, Z.wide, 1e-9) || near(width, box.width, 0.5) || near(height, box.height, 0.5);
      assert.ok(tight, `${c.label}: z=${f.z} leaves room to spare`);
    }
  }
});

test('framingFor: no bench, sign, ballot or badge is ever half under a rail or the corner row', () => {
  for (const c of ALL) {
    const f = frame(c);
    for (const b of benchBoxes(c, f)) {
      assert.ok(clearOfEdges(b, c.screen, c.viewport.cover), `${c.label}: ${b.id} at g=${b.g} straddles an edge`);
    }
  }
});

test('framingFor: kept benches (a President discarding: their own) show whole above the tray', () => {
  for (const c of ALL.filter((k) => roomy(k.screen))) {
    const f = frame(c);
    assert.ok(f.z > Z.fit, `${c.label}: pulled out to the floor, z=${f.z}`);
    const keep = c.shot.drift || c.viewport.badges ? null : new Set(c.shot.keep);
    for (const b of benchBoxes(c, f).filter((k) => !keep || keep.has(k.id))) {
      assert.ok(inFrame(b, c.screen, c.viewport.cover), `${c.label}: ${b.id} at g=${b.g} is cut off`);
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

test('framingFor: the camera never zooms past what the shot asks, unless the fog forces it', () => {
  for (const c of ALL.filter((k) => roomy(k.screen))) {
    const f = frame(c);
    const asked = c.shot.drift ? Z.wide : c.shot.zoom;
    assert.ok(f.z <= asked + 1e-9, `${c.label}: z=${f.z} over ${asked}`);
  }
});

test('framingFor: the focus hits its mark whenever that pan keeps every rule', () => {
  for (const c of ALL.filter((k) => !k.shot.drift && !['wide', 'crane'].includes(k.shot.target.kind))) {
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
    const keep = new Set(c.shot.keep);
    const fine =
      rowAtTop(c.screen, ideal) >= FOG_TOP &&
      benchBoxes(c, ideal).every(
        (b) =>
          clearOfEdges(b, c.screen, cover) && (!keep.has(b.id) || inFrame(b, c.screen, cover)),
      );
    if (!fine) continue;
    assert.ok(near(f.x, ideal.x, 1e-6) && near(f.y, ideal.y, 1e-6), c.label);
  }
});

test('framingFor: a bystander sees the whole chamber, drifting toward the actor', () => {
  for (const screen of SCREENS) {
    for (const n of COUNTS) {
      const seats = tableOf(n, screen.orientation);
      const president = [...seats.keys()][2]!;
      const c = caseOf(screen, n, 0, shotOf(seat(president), Z.wide, { drift: true, keep: ['a', president] }));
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

const plain = (key: string) => shotOf(seat('a'), Z.seat, { key });
const moment = (key: string) => shotOf(WIDE, Z.wide, { key, fromMoment: true });
const crane = (key: string) => shotOf(CRANE, Z.wide, { key });

/** Every shot change (different keys) and how a waiting phone or desktop takes it. */
const CHANGES: [Shot, Shot, Transition][] = [
  [plain('a'), plain('b'), 'cut'],
  [plain('a'), moment('b'), 'move'],
  [moment('a'), plain('b'), 'move'],
  [moment('a'), moment('b'), 'move'],
  [plain('a'), crane('b'), 'move'],
  [crane('a'), plain('b'), 'cut'],
];

/** Every turn and reduced-motion setting. */
const SETTINGS = [false, true].flatMap((yourTurn) =>
  [false, true].map((reducedMotion) => ({ yourTurn, reducedMotion })),
);

test('transitionFor: first paint, reconnect and resize never swoop', () => {
  for (const setting of SETTINGS) {
    for (const next of [plain('k'), moment('k'), crane('k')]) {
      for (const prev of [null, plain('k'), moment('k')]) {
        assert.equal(transitionFor({ prev, next, ...setting }), 'none');
      }
    }
  }
});

test('transitionFor: reduced motion always cuts', () => {
  for (const [prev, next] of CHANGES) {
    const label = `${prev.key}->${next.key}`;
    assert.equal(transitionFor({ prev, next, yourTurn: false, reducedMotion: true }), 'cut', label);
    assert.equal(transitionFor({ prev, next, yourTurn: true, reducedMotion: true }), 'cut', label);
  }
});

test("transitionFor: moves on the viewer's turn, in and out of moments and onto the crane", () => {
  for (const [prev, next, waiting] of CHANGES) {
    const noMotion = { reducedMotion: false } as const;
    assert.equal(transitionFor({ prev, next, ...noMotion, yourTurn: true }), 'move');
    assert.equal(transitionFor({ prev, next, ...noMotion, yourTurn: false }), waiting);
  }
});
