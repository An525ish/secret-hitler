import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId } from '@secret-hitler/core';

/** Percent of the stage box, 0 to 100 on each axis. */
export type Point = { x: number; y: number };
export type Orientation = 'portrait' | 'landscape';

/** The middle of the chamber floor, the same in both orientations. */
export const CENTER: Point = { x: 50, y: 50 };

/**
 * The horseshoe the benches stand on: an ellipse round `CENTER`, radii in stage percent. Your
 * bench is its near end (straight below the centre); the far end is left open for the rostrum.
 */
export const FLOOR: Record<Orientation, { rx: number; ry: number }> = {
  portrait: { rx: 37, ry: 33 },
  landscape: { rx: 38, ry: 31 },
};

/** A box in stage percent: its top-left corner and size. */
export type Rect = { x: number; y: number; w: number; h: number };

/**
 * The far end of the chamber, in the horseshoe's open end. `lamp` centres the rostrum (the jade
 * lamp on its desk, the tracker on its front); `deck` and `discard` stand on the desk either side
 * of the lamp. `bounds` covers all of it: the tap target for the boards sheet.
 */
export const ROSTRUM: Record<
  Orientation,
  { lamp: Point; deck: Point; discard: Point; bounds: Rect }
> = {
  portrait: {
    lamp: { x: 50, y: 10 },
    deck: { x: 35, y: 10 },
    discard: { x: 65, y: 10 },
    bounds: { x: 28, y: 3.5, w: 44, h: 13 },
  },
  landscape: {
    lamp: { x: 50, y: 11 },
    deck: { x: 41.5, y: 11 },
    discard: { x: 58.5, y: 11 },
    bounds: { x: 37, y: 1.5, w: 26, h: 19 },
  },
};

/** The rostrum's lamp and the deck and discard on its desk: where cards come from and go. */
export const PILES: Record<Orientation, { deck: Point; discard: Point; lamp: Point }> = {
  portrait: pilesOf('portrait'),
  landscape: pilesOf('landscape'),
};

function pilesOf(o: Orientation) {
  const { deck, discard, lamp } = ROSTRUM[o];
  return { deck, discard, lamp };
}

/**
 * Where each arm runs, in degrees on the ellipse (90 is your bench, 270 the rostrum, screen y
 * down): from `front` past your bench to `gap` short of the rostrum. `aspect` is a typical stage
 * width over height, so benches are spaced evenly on screen rather than in percent.
 */
const ARMS: Record<Orientation, { front: number; gap: number; aspect: number }> = {
  portrait: { front: 28, gap: 22, aspect: 0.8 },
  landscape: { front: 26, gap: 22, aspect: 2.2 },
};

/** Samples per arm when measuring it: under a degree apart, finer than anyone can see. */
const STEPS = 180;

function onFloor(deg: number, o: Orientation): Point {
  const rad = (deg * Math.PI) / 180;
  const { rx, ry } = FLOOR[o];
  return { x: CENTER.x + rx * Math.cos(rad), y: CENTER.y + ry * Math.sin(rad) };
}

/** `k` points from `from` to `to` degrees, both ends included, evenly spaced on screen. */
function arm(k: number, from: number, to: number, o: Orientation): Point[] {
  const { aspect } = ARMS[o];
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
  return Array.from({ length: k }, (_, j) => {
    const target = (length * (j + 0.5)) / k;
    const deg = marks.find((m) => m.walked >= target - 1e-9)?.deg ?? to;
    const { x, y } = onFloor(deg, o);
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  });
}

/**
 * Your bench at the near end, then clockwise on screen: up the left arm to the rostrum, then down
 * the right arm back to you. The left arm takes the odd bench.
 */
function horseshoe(n: number, o: Orientation): Point[] {
  const { front, gap } = ARMS[o];
  const others = n - 1;
  const left = arm(Math.ceil(others / 2), 90 + front, 270 - gap, o);
  const right = arm(Math.floor(others / 2), 270 + gap, 450 - front, o);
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
  return new Map(rotated.map((p, i): [PlayerId, Point] => [p.id, points[i]]));
}
