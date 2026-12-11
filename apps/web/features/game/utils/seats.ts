import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId } from '@secret-hitler/core';

/** Percent of the stage box, 0 to 100 on each axis. */
export type Point = { x: number; y: number };
export type Orientation = 'portrait' | 'landscape';

/** The middle of the chamber floor, the same in both orientations. */
export const CENTER: Point = { x: 50, y: 50 };

/**
 * The horseshoe the benches stand on: an ellipse round `CENTER`, radii in stage percent. Your
 * bench is its near end (straight below the centre); the rostrum sits on the far end.
 * Portrait runs tall so each sign clears the bench behind it on a narrow phone.
 */
export const FLOOR: Record<Orientation, { rx: number; ry: number }> = {
  portrait: { rx: 40, ry: 41.3 },
  landscape: { rx: 38.5, ry: 29.2 },
};

/** A box in stage percent: its top-left corner and size. */
export type Rect = { x: number; y: number; w: number; h: number };

/**
 * The head of the chamber, on the horseshoe's far point: the carpet runs into its desk's sides,
 * so it sits on the ring like the head seat. `lamp` centres the rostrum (the jade lamp on its
 * desk, the tracker on its front); `deck` and `discard` stand on the desk either side of the
 * lamp. `bounds` covers all of it at every box shape: the tap target for the boards sheet.
 */
export const ROSTRUM: Record<
  Orientation,
  { lamp: Point; deck: Point; discard: Point; bounds: Rect }
> = {
  portrait: {
    lamp: { x: 50, y: 10.3 },
    deck: { x: 35, y: 10.3 },
    discard: { x: 65, y: 10.3 },
    bounds: { x: 28, y: 3.1, w: 44, h: 15.5 },
  },
  landscape: {
    lamp: { x: 50, y: 17 },
    deck: { x: 44, y: 17 },
    discard: { x: 56, y: 17 },
    bounds: { x: 39, y: 7.5, w: 22, h: 20 },
  },
};

/**
 * The rostrum as drawn (`Rostrum`), in cqmin from its centre: its widest half, lamp top and plaque
 * foot, and its desk front (`desk`). `rostrum-scale` multiplies it by `scale` on a landscape box
 * at least `big` px tall. Change them together.
 */
export const BODY = {
  half: 22,
  top: -9.35,
  foot: 10.4,
  desk: { half: 20.25, top: 3.35, bottom: 9.35 },
  big: 480,
  scale: 0.7,
};

/** The rostrum's scale on a `width` × `height` px box, as `rostrum-scale` sets it. */
export const bodyScale = (width: number, height: number) =>
  width > height && height >= BODY.big ? BODY.scale : 1;

/** The rostrum as drawn on a `width` × `height` px box, in stage percent. */
export function rostrumBox(o: Orientation, width: number, height: number): Rect {
  const cq = (Math.min(width, height) / 100) * bodyScale(width, height);
  const half = ((BODY.half * cq) / width) * 100;
  const { lamp } = ROSTRUM[o];
  return {
    x: lamp.x - half,
    y: lamp.y + ((BODY.top * cq) / height) * 100,
    w: 2 * half,
    h: (((BODY.foot - BODY.top) * cq) / height) * 100,
  };
}

/** The rostrum's lamp and the deck and discard on its desk: where cards come from and go. */
export const PILES: Record<Orientation, { deck: Point; discard: Point; lamp: Point }> = {
  portrait: pilesOf('portrait'),
  landscape: pilesOf('landscape'),
};

function pilesOf(o: Orientation) {
  const { deck, discard, lamp } = ROSTRUM[o];
  return { deck, discard, lamp };
}

type Arms = {
  front: number;
  gap: number;
  longer: { front: number; gap: number };
  aspect: number;
  spread: number;
  zigzag: number;
  far: number;
  farFive: number;
};

/**
 * Where each arm runs, in degrees on the ellipse (90 is your bench, 270 the rostrum, screen y
 * down): from `front` past your bench to `gap` short of the rostrum. When the benches don't split
 * evenly, both arms run `longer` degrees further at each end, so they stay mirror images: the same
 * span, the same distance from you and from the rostrum. `aspect` is a typical stage width over height, so
 * benches are spaced evenly on screen rather than in percent; `spread` under 1 widens the
 * spacing toward your end. `zigzag` pulls every second bench from your end that share of the way
 * in toward the middle line, so on a narrow phone each sign clears the bench behind it. `far` is
 * how far along the arm the last bench sits, just short of the rostrum on the ring; `farFive` on
 * a five-bench arm, so its benches stay as far apart as the rest.
 */
const ARMS: Record<Orientation, Arms> = {
  portrait: {
    front: 31,
    gap: 22.1,
    longer: { front: 1.8, gap: 9.7 },
    aspect: 0.3,
    spread: 0.9,
    zigzag: 0.2,
    far: 0.75,
    farFive: 0.79,
  },
  landscape: {
    front: 10.3,
    gap: 19.6,
    longer: { front: 0, gap: 0 },
    aspect: 3.8,
    spread: 1,
    zigzag: 0,
    far: 0.95,
    farFive: 0.95,
  },
};

/** Samples per arm when measuring it: under a degree apart, finer than anyone can see. */
const STEPS = 180;

function onFloor(deg: number, o: Orientation): Point {
  const rad = (deg * Math.PI) / 180;
  const { rx, ry } = FLOOR[o];
  return { x: CENTER.x + rx * Math.cos(rad), y: CENTER.y + ry * Math.sin(rad) };
}

/**
 * `k` points from `from` to `to` degrees, spaced on screen: the first a half space in from your
 * end, the last at the arm's `far` share, where it flanks the rostrum a bench's gap off. The
 * start is set by `most`, the fuller arm's count, so a shorter arm starts where its twin does and
 * only spaces its benches wider. `yoursAtEnd` when your bench is past `to`
 * rather than `from`.
 */
function arm(
  k: number,
  most: number,
  from: number,
  to: number,
  o: Orientation,
  yoursAtEnd: boolean,
): Point[] {
  const { aspect, spread, zigzag } = ARMS[o];
  const far = k >= 5 ? ARMS[o].farFive : ARMS[o].far;
  const marks = [{ deg: from, walked: 0 }];
  let prev = onFloor(from, o);
  for (let i = 1; i <= STEPS; i++) {
    const deg = from + ((to - from) * i) / STEPS;
    const next = onFloor(deg, o);
    const walked = marks[i - 1]!.walked + Math.hypot((next.x - prev.x) * aspect, next.y - prev.y);
    marks.push({ deg, walked });
    prev = next;
  }
  const length = marks[STEPS]!.walked;
  const near = 0.5 / most;
  return Array.from({ length: k }, (_, j) => {
    const fromYou = yoursAtEnd ? k - 1 - j : j;
    const out = k === 1 ? near : near + ((far - near) * fromYou) / (k - 1);
    const share = yoursAtEnd ? 1 - out : out;
    const walked = yoursAtEnd ? 1 - (1 - share) ** spread : share ** spread;
    const goal = length * walked;
    const at = Math.max(
      1,
      marks.findIndex((m) => m.walked >= goal - 1e-9),
    );
    const [a, b] = [marks[at - 1]!, marks[at]!];
    // Between two samples, so an arm and its mirror land on the same degrees from either end.
    const deg =
      b.walked > a.walked
        ? a.deg + ((b.deg - a.deg) * (goal - a.walked)) / (b.walked - a.walked)
        : b.deg;
    const { x, y } = onFloor(deg, o);
    const pull = (yoursAtEnd ? k - 1 - j : j) % 2 === 1 ? zigzag : 0;
    const round = (v: number) => Math.round(v * 100) / 100;
    return { x: round(x + (CENTER.x - x) * pull), y: round(y) };
  });
}

/**
 * Your bench at the near end, then clockwise on screen: up the left arm to the rostrum, then down
 * the right arm back to you. The two arms mirror each other: the benches nearest you and the
 * ones flanking the rostrum are equally far from each, and with an even count of others the
 * benches match pair for pair. With an odd count the left arm takes the extra bench and spaces
 * it in, so it is the only place the two sides differ.
 */
function horseshoe(n: number, o: Orientation): Point[] {
  const { front, gap, longer } = ARMS[o];
  const others = n - 1;
  const most = Math.ceil(others / 2);
  const reach = others % 2 === 1 ? longer : { front: 0, gap: 0 };
  const start = 90 + front - reach.front;
  const end = 270 - gap + reach.gap;
  const left = arm(most, most, start, end, o, false);
  const right = arm(Math.floor(others / 2), most, 540 - end, 540 - start, o, true);
  return [onFloor(90, o), ...left, ...right];
}

/** Bench points: index 0 is the viewer (or player 0 on the table), the rest clockwise on screen. */
export function seatPositions(n: number, orientation: Orientation): Point[] {
  if (!Number.isInteger(n) || n < MIN_PLAYERS || n > MAX_PLAYERS) {
    throw new RangeError(`No chamber for ${n} players`);
  }
  return horseshoe(n, orientation);
}

/** Closest distance between two benches, in stage percent. */
export function seatGap(n: number, orientation: Orientation): number {
  const points = seatPositions(n, orientation);
  let gap = 100;
  for (const [i, a] of points.entries()) {
    for (const b of points.slice(i + 1)) gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y));
  }
  return gap;
}

/** Lerp from `p` toward the floor's centre: 0 stays at `p`, 1 reaches the centre. */
export function toward(p: Point, t: number): Point {
  return { x: p.x * (1 - t) + CENTER.x * t, y: p.y * (1 - t) + CENTER.y * t };
}

/** Seat point per player id. `anchorId` sits at index 0 (the viewer). */
export function seatMap(
  players: readonly { id: PlayerId }[],
  anchorId: PlayerId,
  o: Orientation,
): Map<PlayerId, Point> {
  const start = Math.max(
    0,
    players.findIndex((p) => p.id === anchorId),
  );
  const rotated = [...players.slice(start), ...players.slice(0, start)];
  const points = seatPositions(players.length, o);
  return new Map(rotated.map((p, i): [PlayerId, Point] => [p.id, points[i]!]));
}
