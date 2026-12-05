import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId } from '@secret-hitler/core';

/** Percent of the stage box, 0 to 100 on each axis. */
export type Point = { x: number; y: number };
export type Orientation = 'portrait' | 'landscape';

const CENTER: Point = { x: 50, y: 50 };
/** Landscape tables seat one player at each end from this count up. */
const END_SEATS_FROM = 8;

/** The `table-wood` rectangle: `[start, end]` on each axis. */
export const TABLE_RECT: Record<Orientation, { x: [number, number]; y: [number, number] }> = {
  portrait: { x: [30, 70], y: [14, 86] },
  landscape: { x: [18, 82], y: [30, 70] },
};

export const PILES: Record<Orientation, { deck: Point; discard: Point; lamp: Point }> = {
  portrait: { deck: { x: 50, y: 36 }, discard: { x: 50, y: 64 }, lamp: CENTER },
  landscape: { deck: { x: 36, y: 50 }, discard: { x: 64, y: 50 }, lamp: CENTER },
};

/** `k` evenly spaced values over [24, 76], both ends included. Every table side has k >= 2. */
const spread = (k: number) => Array.from({ length: k }, (_, i) => 24 + (i * 52) / (k - 1));

/** Tall table: viewer at the near end, then up the left side, the far end, down the right side. */
function portrait(n: number): Point[] {
  const others = n - 1;
  const far = others % 2 === 1;
  const side = spread((far ? others - 1 : others) / 2);
  return [
    { x: 50, y: 94 },
    ...side.toReversed().map((y) => ({ x: 12, y })),
    ...(far ? [{ x: 50, y: 6 }] : []),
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
  const start = Math.max(0, players.findIndex((p) => p.id === anchorId));
  const rotated = [...players.slice(start), ...players.slice(0, start)];
  const points = seatPositions(players.length, o);
  return new Map(rotated.map((p, i): [PlayerId, Point] => [p.id, points[i]]));
}
