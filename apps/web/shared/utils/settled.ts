/**
 * A count's settled mark: the lowest it has been since its board appeared. Slots under it were
 * already filled and sit still; a count that drops (a new game, a replay stepping back) lowers
 * it, so those slots stamp in again when they refill.
 */
export function settle(settled: number, count: number): number {
  return Math.min(settled, count);
}

/** Whether slot `i` (0-based) filled while the board was on screen, so it plays its entrance. */
export function stampsIn(i: number, settled: number, count: number): boolean {
  return i >= settled && i < count;
}
