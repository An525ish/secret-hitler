/** Far enough up to be deliberate, short enough for a thumb flick. */
export const SWIPE_MIN_PX = 48;

/** Mostly upward and past the threshold. Screen y grows downward, so up is negative. */
export function isSwipeUp(dx: number, dy: number): boolean {
  return dy <= -SWIPE_MIN_PX && Math.abs(dy) > Math.abs(dx) * 1.5;
}

/** How far the card follows the finger: up only, eased past the threshold. */
export function dragOffset(dy: number): number {
  if (dy >= 0) return 0;
  return dy >= -SWIPE_MIN_PX ? dy : -SWIPE_MIN_PX + (dy + SWIPE_MIN_PX) / 3;
}
