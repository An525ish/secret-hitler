import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOSEUP_COVER,
  Z,
  type Shot,
  type ShotTarget,
} from '../../../../../features/game/utils/camera.ts';
import {
  framingFor,
  transitionFor,
  type Transition,
  type Viewport,
} from '../../../../../features/game/utils/framing.ts';
import {
  PILES,
  TABLE_RECT,
  seatMap,
  toward,
  type Orientation,
  type Point,
} from '../../../../../features/game/utils/seats.ts';
import { newGame, view } from '../../../../helpers/views.ts';

const COUNTS = [5, 6, 7, 8, 9, 10];
const ORIENTATIONS: Orientation[] = ['portrait', 'landscape'];
const TIERS = Object.values(CLOSEUP_COVER);
const TURN = TIERS.map((c) => c.turn);
const CLAIMS = TIERS.map((c) => c.claims);
const GAME_OVER = TIERS.map((c) => c.gameOver);
/** No tray, then every cover any tier can show. */
const COVERS = [...new Set([0, ...TURN, ...CLAIMS, ...GAME_OVER])];
/** Share of the table's width and height that must stay in the visible stage. */
const KEEP = 0.25;
const EPSILON = 1e-9;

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
  ...extra,
});

/** The table view's seats for `n` real players. */
const tableOf = (n: number, o: Orientation) => seatMap(view(newGame(n), 'table').players, null, o);

/** Where a stage point ends up on screen: translate after scale about the centre. */
const onScreen = (p: number, t: number, z: number) => 50 + t + z * (p - 50);

const near = (actual: number, expected: number, tolerance = EPSILON) =>
  Math.abs(actual - expected) <= tolerance;

/** How much of the table shows inside `[0, visible]` on one axis, and how much must. */
function tableShown(t: number, z: number, [start, end]: [number, number], visible: number) {
  const a = onScreen(start, t, z);
  const b = onScreen(end, t, z);
  return { shown: Math.min(b, visible) - Math.max(a, 0), keep: Math.min(KEEP * (b - a), visible) };
}

/** The spec's focus point, worked out independently of the module. */
function focusOf(target: ShotTarget, seats: Map<string, Point>, o: Orientation): Point {
  if (target.kind === 'deck') return PILES[o].deck;
  if (target.kind === 'seat') return toward(seats.get(target.id)!, 0.2);
  if (target.kind === 'pair') {
    const a = seats.get(target.a)!;
    const b = seats.get(target.b)!;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return PILES[o].lamp;
}

type Case = { label: string; shot: Shot; seats: Map<string, Point>; viewport: Viewport };

/** Shots aimed at `targets`, at every count and orientation, over `covers`. */
function cases(covers: number[], targets: (ids: string[]) => Shot[]): Case[] {
  return COUNTS.flatMap((n) =>
    ORIENTATIONS.flatMap((orientation) => {
      const seats = tableOf(n, orientation);
      const shots = targets([...seats.keys()]);
      return covers.flatMap((cover) =>
        shots.map((shot) => ({
          label: `n=${n} ${orientation} cover=${cover} ${JSON.stringify(shot.target)}`,
          shot,
          seats,
          viewport: { orientation, cover },
        })),
      );
    }),
  );
}

const seatShots = (ids: string[]) =>
  ids.flatMap((id) => [shotOf(seat(id), Z.waiting), shotOf(seat(id), Z.target)]);
const pairShots = (ids: string[]) =>
  ids.flatMap((a, i) => ids.slice(i + 1).map((b) => shotOf(pair(a, b), Z.pairMax)));
/** Every target the camera has. */
const everything = (ids: string[]) => [
  shotOf(WIDE, Z.wide),
  shotOf(CRANE, Z.crane),
  shotOf(DECK, Z.deck),
  ...seatShots(ids),
  ...pairShots(ids),
];

/** Frame one shot on `n` real seats. */
const frame = (target: ShotTarget, zoom: number, n: number, orientation: Orientation, cover = 0) =>
  framingFor(shotOf(target, zoom), tableOf(n, orientation), { orientation, cover });

/** Each axis: where the focus lands, where it should, and the table on screen there. */
function axes({ shot, seats, viewport }: Case) {
  const { x, y, z, focus } = framingFor(shot, seats, viewport);
  const visible = 100 * (1 - viewport.cover);
  const table = TABLE_RECT[viewport.orientation];
  const f = focusOf(shot.target, seats, viewport.orientation);
  return {
    z,
    focus,
    expected: f,
    list: [
      { name: 'x', f: f.x, t: x, mark: 50, visible: 100, span: table.x },
      { name: 'y', f: f.y, t: y, mark: visible / 2, visible, span: table.y },
    ],
  };
}

test('framingFor: wide and crane frame the lamp with no pan; zoom stays in range', () => {
  for (const orientation of ORIENTATIONS) {
    const seats = tableOf(5, orientation);
    const viewport: Viewport = { orientation, cover: 0 };
    const focus = PILES[orientation].lamp;
    for (const shot of [shotOf(WIDE, Z.wide), shotOf(CRANE, Z.crane)]) {
      const framing = framingFor(shot, seats, viewport);
      assert.deepEqual(framing, { x: 0, y: 0, z: shot.zoom, focus });
    }
    assert.equal(framingFor(shotOf(WIDE, 3), seats, viewport).z, Z.max);
    assert.equal(framingFor(shotOf(WIDE, 0.5), seats, viewport).z, Z.crane);
  }
});

test('framingFor: the focus hits its mark unless a quarter of the table would not show', () => {
  for (const c of cases(COVERS, everything)) {
    const { z, focus, expected, list } = axes(c);
    assert.deepEqual(focus, expected, c.label);
    assert.ok(z >= Z.crane && z <= Z.max, `${c.label}: z=${z}`);
    for (const { name, f, t, mark, visible, span } of list) {
      const ideal = tableShown(mark - 50 - z * (f - 50), z, span, visible);
      const { shown, keep } = tableShown(t, z, span, visible);
      const label = `${c.label} ${name}`;
      assert.ok(shown >= keep - EPSILON, `${label}: only ${shown} of the table shows`);
      if (ideal.shown >= ideal.keep - EPSILON) {
        assert.ok(near(onScreen(f, t, z), mark, 2), `${label}: focus off its mark`);
      } else {
        assert.ok(near(shown, keep), `${label}: stopped at ${shown}, not at ${keep}`);
      }
    }
  }
});

test('framingFor: real shots land on their mark without the table limit', () => {
  const mild = (cover: number) => cover <= CLOSEUP_COVER.medium.turn;
  const yours = cases(TURN, ([you]) => [shotOf(seat(you), Z.waiting)]);
  const real = [
    ...cases(COVERS, () => [shotOf(WIDE, Z.wide), shotOf(CRANE, Z.crane)]),
    ...cases(TURN, () => [shotOf(DECK, Z.deck)]),
    ...cases([0, ...CLAIMS], seatShots),
    ...yours.filter((c) => c.viewport.orientation === 'portrait' || mild(c.viewport.cover)),
  ];
  for (const c of real) {
    const { z, list } = axes(c);
    for (const { name, f, t, mark } of list) {
      assert.ok(near(onScreen(f, t, z), mark, 2), `${c.label} ${name}`);
    }
  }
});

test('framingFor: a President discarding sees their seat above the tray', () => {
  const cover = CLOSEUP_COVER.compact.turn;
  const portrait = frame(seat('a'), Z.waiting, 5, 'portrait', cover);
  assert.ok(near(portrait.y, -63), `on its mark: ${portrait.y}`);
  assert.ok(near(onScreen(88, portrait.y, portrait.z), 34.5));

  const landscape = frame(seat('a'), Z.waiting, 5, 'landscape', cover);
  assert.ok(near(landscape.y, -62.5), `held by the table: ${landscape.y}`);
  assert.ok(near(onScreen(82, landscape.y, landscape.z), 27.5));
  assert.ok(near(onScreen(90, landscape.y, landscape.z), 37.5));
});

test('framingFor: a voting pair sits wholly above the tray whenever it fits at all', () => {
  for (const { label, shot, seats, viewport } of cases([0, ...TURN, ...CLAIMS], pairShots)) {
    if (shot.target.kind !== 'pair') continue;
    const [a, b] = [seats.get(shot.target.a)!, seats.get(shot.target.b)!];
    const visible = 100 * (1 - viewport.cover);
    const { x, y, z } = framingFor(shot, seats, viewport);
    const open = framingFor(shot, seats, { ...viewport, cover: 0 });
    assert.ok(z >= Z.crane && z <= open.z && open.z <= Z.pairMax, `${label}: z=${z}`);
    if (Z.crane * Math.abs(a.y - b.y) > visible) {
      assert.equal(z, Z.crane, `${label}: too tall, pulls all the way out`);
      continue;
    }
    for (const p of [a, b]) {
      const [sx, sy] = [onScreen(p.x, x, z), onScreen(p.y, y, z)];
      assert.ok(sx >= 0 && sx <= 100, `${label}: x=${sx}`);
      assert.ok(sy >= 0 && sy <= visible, `${label}: y=${sy} under the tray`);
    }
  }
});

test('framingFor: a bottom-row pair on desktop rises above the tray, held by the table', () => {
  const { x, y, z } = frame(pair('a', 'b'), Z.pairMax, 5, 'landscape', CLOSEUP_COVER.wide.turn);
  assert.equal(z, Z.pairMax);
  assert.ok(near(x, 18.2) && near(y, -64), `(${x}, ${y})`);
  assert.ok(near(onScreen(90, y, z), 42));
  assert.ok(near(onScreen(70, y, z), 14), 'a quarter of the table still shows');
});

test('framingFor: game over lifts the table above the replay strip or fills the space', () => {
  for (const orientation of ORIENTATIONS) {
    const [top, bottom] = TABLE_RECT[orientation].y;
    for (const cover of GAME_OVER) {
      const visible = 100 * (1 - cover);
      const { y, z } = frame(CRANE, Z.crane, 10, orientation, cover);
      const label = `${orientation} cover=${cover}`;
      assert.ok(near(onScreen(50, y, z), visible / 2), `${label}: lamp off the mark`);
      const [a, b] = [onScreen(top, y, z), onScreen(bottom, y, z)];
      const clear = a >= 0 && b <= visible;
      const fills = a <= 0 && b >= visible;
      assert.ok(clear || fills, `${label}: table at [${a}, ${b}]`);
    }
  }
});

test('framingFor: a seat or pair missing from the table falls back to wide', () => {
  const seats = tableOf(5, 'portrait');
  for (const cover of COVERS) {
    const viewport: Viewport = { orientation: 'portrait', cover };
    const wide = framingFor(shotOf(WIDE, Z.wide), seats, viewport);
    assert.deepEqual(framingFor(shotOf(seat('zz'), Z.target), seats, viewport), wide);
    assert.deepEqual(framingFor(shotOf(pair('a', 'zz'), Z.pairMax), seats, viewport), wide);
  }
});

const plain = (key: string) => shotOf(seat('a'), Z.waiting, { key });
const moment = (key: string) => shotOf(WIDE, Z.wide, { key, fromMoment: true });
const crane = (key: string) => shotOf(CRANE, Z.crane, { key });

/** Every shot change (different keys) and how a waiting phone or desktop takes it. */
const CHANGES: [Shot, Shot, Transition][] = [
  [plain('a'), plain('b'), 'cut'],
  [plain('a'), moment('b'), 'move'],
  [moment('a'), plain('b'), 'move'],
  [moment('a'), moment('b'), 'move'],
  [plain('a'), crane('b'), 'move'],
  [crane('a'), plain('b'), 'cut'],
];

/** Every surface, turn and reduced-motion setting. */
const SETTINGS = (['seat', 'table'] as const).flatMap((surface) =>
  [false, true].flatMap((yourTurn) =>
    [false, true].map((reducedMotion) => ({ surface, yourTurn, reducedMotion })),
  ),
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

test('transitionFor: reduced motion always cuts, otherwise the TV always moves', () => {
  for (const setting of SETTINGS) {
    for (const [prev, next] of CHANGES) {
      const label = `${JSON.stringify(setting)} ${prev.key}->${next.key}`;
      const result = transitionFor({ prev, next, ...setting });
      if (setting.reducedMotion) assert.equal(result, 'cut', label);
      else if (setting.surface === 'table') assert.equal(result, 'move', label);
    }
  }
});

test('transitionFor: a seat moves on its turn, in and out of moments and onto the crane', () => {
  for (const [prev, next, waiting] of CHANGES) {
    const seatTurn = { surface: 'seat', reducedMotion: false } as const;
    assert.equal(transitionFor({ prev, next, ...seatTurn, yourTurn: true }), 'move');
    assert.equal(transitionFor({ prev, next, ...seatTurn, yourTurn: false }), waiting);
  }
});
