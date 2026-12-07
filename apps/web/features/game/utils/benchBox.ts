import type { Orientation } from './seats.ts';

/** The camera box (`stage-box`) in px. */
export type BoxPx = { width: number; height: number };

/** How far a bench reaches from its point (its tile's centre), in px, before the label scale. */
export type Extent = { left: number; right: number; top: number; bottom: number };

const REM = 16;
/** `--you` on your bench's tile. */
const YOU = 1.35;

/**
 * `--bench` in `bench-tile` (`assembly-stage.css`), the width of a bench at the front of the
 * floor: the smaller of `cw` of the box's width, `ch` of its height and `gap` (the closest seat
 * spacing, `seatGap`) times `cqmin`, clamped to `[min, max]` px. Change both together.
 */
export const BENCH_SIZE: Record<
  Orientation,
  { cw: number; ch: number; gap: number; min: number; max: number }
> = {
  portrait: { cw: 0.27, ch: 0.15, gap: 1.5, min: 3.25 * REM, max: 7.5 * REM },
  landscape: { cw: 0.115, ch: 0.2, gap: 1.5, min: 3.25 * REM, max: 8.5 * REM },
};

/** A bench's `em` in px: a fifth of its width, shrunk with depth (`y`), grown when it is yours. */
export function benchEm(o: Orientation, box: BoxPx, gap: number, y: number, you: boolean) {
  const size = BENCH_SIZE[o];
  const fit = Math.min(
    size.cw * box.width,
    size.ch * box.height,
    (gap * size.gap * Math.min(box.width, box.height)) / 100,
  );
  const base = Math.min(size.max, Math.max(size.min, fit));
  return (base * (0.6 + y * 0.005) * (you ? YOU : 1)) / 5;
}

/** A box in px from a bench's point, left and up negative. */
export type Span = { left: number; right: number; top: number; bottom: number };

/**
 * The parts of a bench another must not cover, from `Seat`, `DeskProps` and `table.css`, in px
 * from its tile's centre. The office sign (`DeskSign`): its foot 0.9em down the tile, centred,
 * its text 0.4em of an unscaled bench and at least 0.5rem, CHANCELLOR the widest. The raised
 * ballot (`held-ballot`): 3.74em from the left, 1em down, tilted a little. The nameplate: a
 * typical name at the larger, desktop minimum, at most 150 % of the tile.
 */
export function benchParts(
  o: Orientation,
  box: BoxPx,
  gap: number,
  bench: { y: number; you: boolean },
) {
  const em = benchEm(o, box, gap, bench.y, bench.you);
  const h = Math.max((bench.you ? 7.1 : 6.3) * em, 44);
  const top = -h / 2;
  const font = Math.max((0.4 * em) / (bench.you ? YOU : 1), 8);
  const foot = top + 0.9 * em;
  const sign: Span = {
    left: -4.15 * font,
    right: 4.15 * font,
    top: foot - 1.22 * font,
    bottom: foot,
  };
  const w = Math.max(1.5 * em, 14);
  const ballot: Span = {
    left: 1.24 * em,
    right: 1.34 * em + w,
    top: top + em,
    bottom: top + em + 1.4 * w,
  };
  const plateFont = bench.you ? Math.max(0.95 * em, 14) : Math.max(0.62 * em, 13);
  const half = Math.min(3.75 * em, bench.you ? 2.4 * plateFont + 0.5 * em : 3 * plateFont);
  const plateTop = top + (bench.you ? 6.15 * em : 5.08 * em - 0.77 * plateFont);
  const plateH = (bench.you ? 1.3 : 1.54) * plateFont;
  const plate: Span = { left: -half, right: half, top: plateTop, bottom: plateTop + plateH };
  return { em, h, sign, ballot, plate };
}

/**
 * Everything a bench draws: the 5em tile (6.3em tall, 7.1em for yours), the office sign over
 * the head, the raised ballot past the right edge, the nameplates and, at game over, the role
 * badge under the tile (`benchParts` for the first three).
 */
export function benchExtent(
  o: Orientation,
  box: BoxPx,
  gap: number,
  bench: { y: number; you: boolean; badge: boolean },
): Extent {
  const { em, h, sign, ballot, plate } = benchParts(o, box, gap, bench);
  const w = Math.max(5 * em, 44);
  const badge = bench.badge ? 41 : 0;
  const half = Math.max(w / 2, sign.right, plate.right, badge);
  const plateBottom = bench.you ? plate.bottom : 0;
  const badgeBottom = bench.badge ? h / 2 + 0.3 * em + 22 : 0;
  return {
    left: half,
    right: Math.max(half, ballot.right),
    top: Math.max(h / 2, -sign.top),
    bottom: Math.max(h / 2, plateBottom, badgeBottom),
  };
}
