import { AVATAR_COUNT } from '@secret-hitler/core';
import { CHARACTERS, type CharacterInfo } from '../components/art/characters.ts';

/** Any number to a valid avatar slot: truncates, wraps negatives, and maps non-finite input to 0. */
export function wrapAvatar(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return ((Math.trunc(n) % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
}

export function characterOf(n: number): CharacterInfo {
  return CHARACTERS[wrapAvatar(n)] ?? CHARACTERS[0];
}
