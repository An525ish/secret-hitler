import type { Orientation } from './seats.ts';

/** The camera box (`stage-box`) in px. */
export type BoxPx = { width: number; height: number };

/** How far a bench reaches from its point (its tile's centre), in px, before the label scale. */
export type Extent = { left: number; right: number; top: number; bottom: number };

const REM = 16;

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
  return (base * (0.6 + y * 0.005) * (you ? 1.35 : 1)) / 5;
}

/**
 * Everything a bench draws, from `Seat` and `DeskProps`: the 5em tile (6.3em tall, 7.1em for
 * yours), the office sign (its text at least 0.5rem), the raised ballot past the right edge,
 * the nameplates (a typical name; at most 150 % of the tile) and, at game over, the role badge
 * under the tile.
 */
export function benchExtent(
  o: Orientation,
  box: BoxPx,
  gap: number,
  bench: { y: number; you: boolean; badge: boolean },
): Extent {
  const em = benchEm(o, box, gap, bench.y, bench.you);
  const w = Math.max(5 * em, 44);
  const h = Math.max((bench.you ? 7.1 : 6.3) * em, 44);
  const sign = 3.65 * Math.max(0.4 * em, 8);
  const plateFont = bench.you ? Math.max(0.95 * em, 14) : Math.max(0.62 * em, 11);
  const plate = Math.min(3.75 * em, bench.you ? 2.4 * plateFont + 0.5 * em : 3 * plateFont);
  const ballot = 3.84 * em + Math.max(1.5 * em, 14) - w / 2;
  const badge = bench.badge ? 41 : 0;
  const half = Math.max(w / 2, sign, plate, badge);
  const plateBottom = bench.you ? 6.15 * em + 1.3 * plateFont - h / 2 : 0;
  const badgeBottom = bench.badge ? h / 2 + 0.3 * em + 22 : 0;
  return {
    left: half,
    right: Math.max(half, ballot),
    top: h / 2,
    bottom: Math.max(h / 2, plateBottom, badgeBottom),
  };
}
