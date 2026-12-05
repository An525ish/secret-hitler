import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId } from '@secret-hitler/core';

/** Percent of the stage box, 0 to 100 on each axis. */
export type Point = { x: number; y: number };
export type Orientation = 'portrait' | 'landscape';

const CENTER: Point = { x: 50, y: 50 };
/** Landscape tables seat one player at each end from this count up. */
const END_SEATS_FROM = 8;

/** The `table-wood` rectangle: `[start, end]` on each axis. */
export const TABLE_RECT: Record<Orientation, { x: [number, number]; y: [number, number] }> = {
  portrait: { x: [30, 70], y: [18, 82] },
  landscape: { x: [18, 82], y: [30, 70] },
};

export const PILES: Record<Orientation, { deck: Point; discard: Point; lamp: Point }> = {
  portrait: { deck: { x: 50, y: 36 }, discard: { x: 50, y: 64 }, lamp: CENTER },
  landscape: { deck: { x: 36, y: 50 }, discard: { x: 64, y: 50 }, lamp: CENTER },
};

/** `k` evenly spaced values over [24, 76], both ends included. Every table side has k >= 2. */
const spread = (k: number) => Array.from({ length: k }, (_, i) => 24 + (i * 52) / (k - 1));

/**
 * Tall table: viewer at the near end, then up the left side, the far end, down the right side.
 * The end seats sit 12 in from the edge so a whole tile (about 20 % of a 320 × 568 stage) shows.
 */
function portrait(n: number): Point[] {
  const others = n - 1;
  const far = others % 2 === 1;
  const side = spread((far ? others - 1 : others) / 2);
  return [
    { x: 50, y: 88 },
    ...side.toReversed().map((y) => ({ x: 12, y })),
    ...(far ? [{ x: 50, y: 12 }] : []),
    ...side.map((y) => ({ x: 88, y })),
  ];
}

/** Wide table: viewer mid bottom row, then leftward, the left end, the top row, the right end. */
function landscape(n: number): Point[] {
  const ends = n >= END_SEATS_FROM;
  const rest = ends ? n - 2 : n;
  const bottom = spread(Math.ceil(rest / 2)).map((x) => ({ x, y: 90 }));
  const top = spread(Math.floor(rest / 2)).map((x) => ({ x, y: 10 }));
  const viewer = Math.floor(bottom.length / 2);
  return [
    ...bottom.slice(0, viewer + 1).toReversed(),
    ...(ends ? [{ x: 6, y: 50 }] : []),
    ...top,
    ...(ends ? [{ x: 94, y: 50 }] : []),
    ...bottom.slice(viewer + 1).toReversed(),
  ];
}

/** Seat points: index 0 is the viewer (or player 0 on the table), the rest clockwise on screen. */
export function seatPositions(n: number, orientation: Orientation): Point[] {
  if (!Number.isInteger(n) || n < MIN_PLAYERS || n > MAX_PLAYERS) {
    throw new RangeError(`No table for ${n} players`);
  }
  return orientation === 'portrait' ? portrait(n) : landscape(n);
}

/**
 * Closest spacing between two seats on one table side, in stage percent along that side
 * (portrait sides run down the stage, landscape rows across it). 100 when no side has two.
 */
export function seatGap(n: number, orientation: Orientation): number {
  const portraitSides = orientation === 'portrait';
  const points = seatPositions(n, orientation);
  let gap = 100;
  for (const [i, a] of points.entries()) {
    for (const b of points.slice(i + 1)) {
      const sameSide = portraitSides ? a.x === b.x : a.y === b.y;
      if (sameSide) gap = Math.min(gap, Math.abs(portraitSides ? a.y - b.y : a.x - b.x));
    }
  }
  return gap;
}

/** Lerp from `p` toward the table centre: 0 stays at `p`, 1 reaches the centre. */
export function toward(p: Point, t: number): Point {
  return { x: p.x * (1 - t) + CENTER.x * t, y: p.y * (1 - t) + CENTER.y * t };
}

/** Seat point per player id. `anchorId` sits at index 0 (the viewer, or player 0 on the table). */
export function seatMap(
  players: readonly { id: PlayerId }[],
  anchorId: PlayerId | null,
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
