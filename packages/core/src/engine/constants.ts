import type { Policy, Power } from './types.ts';

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;

export const LIBERAL_POLICIES_TO_WIN = 5;
export const FASCIST_POLICIES_TO_WIN = 6;
export const HITLER_ZONE = 3;
export const VETO_UNLOCK = 5;
export const CHAOS_AT = 3;
export const HAND_SIZE = 3;
/** At or below this many living players, only the last Chancellor is term-limited. */
export const SMALL_TABLE = 5;
/** At or below this many players, Hitler knows the Fascists. */
export const HITLER_KNOWS_FASCISTS_MAX = 6;

export const DECK: readonly Policy[] = [
  ...Array<Policy>(6).fill('liberal'),
  ...Array<Policy>(11).fill('fascist'),
];

/** Fascists excluding Hitler, by player count. Liberals fill the rest. */
export const FASCIST_COUNT: Readonly<Record<number, number>> = {
  5: 1,
  6: 1,
  7: 2,
  8: 2,
  9: 3,
  10: 3,
};

type PowerTrack = readonly (Power | null)[];

const SMALL: PowerTrack = [null, null, 'peek', 'execution', 'execution'];
const MEDIUM: PowerTrack = [null, 'investigate', 'specialElection', 'execution', 'execution'];
const LARGE: PowerTrack = [
  'investigate',
  'investigate',
  'specialElection',
  'execution',
  'execution',
];

/** Index = Fascist policy count - 1. The 6th slot is a win, so it has no power. */
export function powerTrack(playerCount: number): PowerTrack {
  if (playerCount <= 6) return SMALL;
  if (playerCount <= 8) return MEDIUM;
  return LARGE;
}
