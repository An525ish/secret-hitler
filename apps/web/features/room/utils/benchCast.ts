import { AVATAR_COUNT } from '@secret-hitler/core';

/**
 * Who sits on the landing chamber's benches: bench i seats character i. The character you
 * picked has left for your seat, so the first character without a bench takes theirs and no
 * bench ever stands empty. Needs one spare character, so `count` stays below `AVATAR_COUNT`.
 */
export function benchCast(avatar: number | null, count: number): number[] {
  if (!Number.isInteger(count) || count < 0 || count >= AVATAR_COUNT) {
    throw new RangeError(`No chamber with ${count} benches`);
  }
  return Array.from({ length: count }, (_, i) => (i === avatar ? count : i));
}
