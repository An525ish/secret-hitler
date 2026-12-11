import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, boxOf } from '../../../../helpers/screens.ts';
import {
  CENTER,
  BODY,
  bodyScale,
  FLOOR,
  PILES,
  ROSTRUM,
  rostrumBox,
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

/** Screen-clockwise angle from `from` to `p` around the centre, in [0, 360). y grows downward. */
function clockwise(from: Point, p: Point): number {
  const angle = (q: Point) => (Math.atan2(q.y - CENTER.y, q.x - CENTER.x) * 180) / Math.PI;
  return (((angle(p) - angle(from)) % 360) + 360) % 360;
}

/** 1 on the floor's ellipse, under 1 inside it. */
function onEllipse({ x, y }: Point, o: Orientation): number {
  const { rx, ry } = FLOOR[o];
  return ((x - CENTER.x) / rx) ** 2 + ((y - CENTER.y) / ry) ** 2;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

for (const o of ORIENTATIONS) {
  test(`seatPositions(${o}): one bench per player, clear of the stage edges`, () => {
    for (const n of COUNTS) {
      const points = seatPositions(n, o);
      assert.equal(points.length, n);
      for (const { x, y } of points) {
        assert.ok(x >= 8 && x <= 92 && y >= 10 && y <= 92, `n=${n}: (${x}, ${y}) is too close`);
      }
    }
  });

  test(`seatPositions(${o}): every bench stands on the horseshoe or a step in from it`, () => {
    for (const n of COUNTS) {
      for (const p of seatPositions(n, o)) {
        const half =
          FLOOR[o].rx * Math.sqrt(Math.max(0, 1 - ((p.y - CENTER.y) / FLOOR[o].ry) ** 2));
        const out = Math.abs(p.x - CENTER.x);
        // Points round to 0.01, which moves the ellipse's half-width at their y by up to 0.01 more.
        assert.ok(
          out <= half + 0.02 && out >= 0.75 * half - 0.02,
          `n=${n}: (${p.x}, ${p.y}) is off it`,
        );
      }
    }
  });

  test(`seatPositions(${o}): the benches nearest you stand on the horseshoe`, () => {
    for (const n of COUNTS) {
      const [, ...rest] = seatPositions(n, o);
      for (const p of [rest[0]!, rest.at(-1)!]) {
        assert.ok(Math.abs(onEllipse(p, o) - 1) < 0.01, `n=${n}: (${p.x}, ${p.y}) is off it`);
      }
    }
  });

  test(`seatPositions(${o}): on a portrait floor, every second bench up an arm steps in`, () => {
    if (o !== 'portrait') return;
    const [, ...rest] = seatPositions(10, o);
    const left = rest.slice(0, 5);
    const right = rest.slice(5).reverse();
    for (const arm of [left, right]) {
      for (const [j, p] of arm.entries()) {
        const on: boolean = Math.abs(onEllipse(p, o) - 1) < 0.01;
        assert.equal(on, j % 2 === 0, `(${p.x}, ${p.y}), bench ${j + 1} from you`);
      }
    }
  });

  test(`seatPositions(${o}): the viewer sits at the near end, straight below the centre`, () => {
    for (const n of COUNTS) {
      assert.deepEqual(seatPositions(n, o)[0], { x: CENTER.x, y: CENTER.y + FLOOR[o].ry });
    }
  });

  test(`seatPositions(${o}): benches run clockwise from the viewer`, () => {
    for (const n of COUNTS) {
      const [viewer, ...rest] = seatPositions(n, o);
      let previous = 0;
      for (const [i, p] of rest.entries()) {
        const angle = clockwise(viewer!, p);
        assert.ok(angle > previous, `n=${n}: bench ${i + 1} breaks clockwise order`);
        previous = angle;
      }
    }
  });

  test(`seatPositions(${o}): the left arm takes the odd bench`, () => {
    for (const n of COUNTS) {
      const [, ...rest] = seatPositions(n, o);
      const left = rest.filter((p) => p.x < CENTER.x).length;
      assert.equal(left, Math.ceil((n - 1) / 2), `n=${n}`);
      assert.equal(rest.length - left, Math.floor((n - 1) / 2), `n=${n}`);
    }
  });

  test(`seatPositions(${o}): benches sit at least 12 apart`, () => {
    for (const n of COUNTS) {
      const points = seatPositions(n, o);
      const gaps = points.flatMap((a, i) => points.slice(i + 1).map((b) => distance(a, b)));
      assert.ok(Math.min(...gaps) >= 12, `n=${n}: two benches are ${Math.min(...gaps)} apart`);
    }
  });

  test(`seatPositions(${o}): the far benches flank the rostrum, never behind or in front of it`, () => {
    const { lamp, bounds } = ROSTRUM[o];
    for (const n of COUNTS) {
      for (const p of seatPositions(n, o)) {
        assert.ok(p.y > lamp.y, `n=${n}: (${p.x}, ${p.y}) sits behind the rostrum`);
        const across = p.x > bounds.x && p.x < bounds.x + bounds.w;
        assert.ok(
          !across || p.y > bounds.y + bounds.h,
          `n=${n}: (${p.x}, ${p.y}) is at the rostrum`,
        );
      }
    }
  });

  test(`seatPositions(${o}): every arm reaches the rostrum end, so no bare floor opens before it`, () => {
    const { bounds } = ROSTRUM[o];
    const limit = bounds.y + bounds.h + 12;
    for (const n of COUNTS) {
      const [, ...rest] = seatPositions(n, o);
      for (const arm of [rest.filter((p) => p.x < CENTER.x), rest.filter((p) => p.x > CENTER.x)]) {
        const y = Math.min(...arm.map((p) => p.y));
        assert.ok(y <= limit, `n=${n}: the far bench of an arm stops at y=${y}, past ${limit}`);
      }
    }
  });

  test(`seatPositions(${o}): the two arms mirror each other about the centre line`, () => {
    const mirrored = (a: Point, b: Point, label: string) => {
      assert.ok(Math.abs(a.x + b.x - 2 * CENTER.x) <= 0.05, `${label}: x ${a.x} vs ${b.x}`);
      assert.ok(Math.abs(a.y - b.y) <= 0.05, `${label}: y ${a.y} vs ${b.y}`);
    };
    for (const n of COUNTS) {
      const [, ...rest] = seatPositions(n, o);
      const left = rest.filter((p) => p.x < CENTER.x);
      const right = rest.filter((p) => p.x > CENTER.x);
      // Your neighbours, and (flat floors) the benches flanking the rostrum, are equally far from
      // each: from you and from the head of the room.
      mirrored(left[0]!, right.at(-1)!, `n=${n} beside you`);
      if (o === 'landscape') mirrored(left.at(-1)!, right[0]!, `n=${n} beside the rostrum`);
      // With an even count of others the benches pair up, every one.
      if (left.length === right.length) {
        for (const [i, p] of left.entries()) mirrored(p, right.at(-1 - i)!, `n=${n} pair ${i}`);
      }
    }
  });

  test(`seatPositions(${o}): RangeError outside 5 to 10 players`, () => {
    assert.throws(() => seatPositions(4, o), RangeError);
    assert.throws(() => seatPositions(11, o), RangeError);
    assert.throws(() => seatPositions(7.5, o), RangeError);
  });

  test(`ROSTRUM(${o}): it heads the ring at its far point, deck and discard flank the lamp`, () => {
    const { deck, discard, lamp, bounds } = ROSTRUM[o];
    assert.deepEqual(PILES[o], { deck, discard, lamp });
    assert.equal(lamp.x, CENTER.x);
    const far = { x: CENTER.x, y: CENTER.y - FLOOR[o].ry };
    assert.ok(far.y > bounds.y && far.y < bounds.y + bounds.h, 'the ring passes by the rostrum');
    assert.ok(deck.x < CENTER.x && discard.x > CENTER.x);
    assert.equal(deck.x + discard.x, 2 * CENTER.x, 'deck and discard sit level with the lamp');
    assert.equal(deck.y, discard.y);
    for (const p of [deck, discard]) {
      assert.ok(Math.abs(p.y - lamp.y) < 5, `(${p.x}, ${p.y}) is off the rostrum desk`);
    }
  });

  test(`ROSTRUM(${o}): the ring runs into the desk's two sides on every screen`, () => {
    for (const screen of SCREENS.filter((s) => s.orientation === o)) {
      const { width, height } = boxOf(screen);
      const cq = (Math.min(width, height) / 100) * bodyScale(width, height);
      const side = ((BODY.desk.half * cq) / width) * 100;
      const { rx, ry } = FLOOR[o];
      const ring = CENTER.y - ry * Math.sqrt(1 - (side / rx) ** 2);
      const { lamp } = ROSTRUM[o];
      const top = lamp.y + ((BODY.desk.top * cq) / height) * 100;
      const bottom = lamp.y + ((BODY.desk.bottom * cq) / height) * 100;
      assert.ok(
        ring >= top && ring <= bottom,
        `${screen.label}: ring at ${ring}, desk ${top}–${bottom}`,
      );
    }
  });

  test(`rostrumBox(${o}): the tap target covers the rostrum as drawn on every screen`, () => {
    const { bounds } = ROSTRUM[o];
    for (const screen of SCREENS.filter((s) => s.orientation === o)) {
      const { width, height } = boxOf(screen);
      const r = rostrumBox(o, width, height);
      assert.ok(r.x >= bounds.x - 1e-9 && r.x + r.w <= bounds.x + bounds.w + 1e-9, screen.label);
      assert.ok(r.y >= bounds.y - 1e-9 && r.y + r.h <= bounds.y + bounds.h + 1e-9, screen.label);
    }
  });

  test(`ROSTRUM(${o}): its bounds hold the lamp and piles, and no bench`, () => {
    const { bounds } = ROSTRUM[o];
    const inside = (p: Point) =>
      p.x > bounds.x && p.x < bounds.x + bounds.w && p.y > bounds.y && p.y < bounds.y + bounds.h;
    const { lamp, deck, discard } = ROSTRUM[o];
    for (const [name, p] of Object.entries({ lamp, deck, discard })) {
      assert.ok(inside(p), name);
    }
    for (const n of COUNTS) {
      for (const p of seatPositions(n, o)) {
        assert.ok(!inside(p), `n=${n}: (${p.x}, ${p.y}) stands in the rostrum`);
      }
    }
  });

  test(`seatGap(${o}): the closest two benches, shrinking as the chamber fills`, () => {
    for (const n of COUNTS) {
      const points = seatPositions(n, o);
      const closest = Math.min(
        ...points.flatMap((a, i) => points.slice(i + 1).map((b) => distance(a, b))),
      );
      assert.equal(seatGap(n, o), closest, `n=${n}`);
    }
    assert.ok(seatGap(10, o) < seatGap(5, o));
  });
}

test('toward: t = 0 keeps the point, t = 1 reaches the centre', () => {
  for (const o of ORIENTATIONS) {
    for (const p of seatPositions(10, o)) {
      assert.deepEqual(toward(p, 0), p);
      assert.deepEqual(toward(p, 1), CENTER);
    }
  }
  assert.deepEqual(toward({ x: 12, y: 76 }, 0.5), { x: 31, y: 63 });
});

test('seatMap: the anchor takes bench 0 and the others keep seat order', () => {
  for (const n of COUNTS) {
    const players = view(newGame(n), 'c').players;
    const ids = players.map((p) => p.id);
    const seats = seatMap(players, ids[2]!, 'portrait');
    assert.deepEqual([...seats.keys()], [...ids.slice(2), ...ids.slice(0, 2)]);
    assert.deepEqual([...seats.values()], seatPositions(n, 'portrait'));
  }
});
