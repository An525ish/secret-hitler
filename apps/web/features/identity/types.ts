import type { PlayerId } from '@secret-hitler/core';

/** `playerId` is missing until the server has confirmed a join with this token. */
export type SavedSeat = { playerId?: PlayerId; token: string };

/** The identity fields written to localStorage. */
export type PersistedIdentity = {
  name: string;
  avatar: number;
  /** Seat tokens by room code: a capability to reclaim that seat after a refresh. */
  seats: Record<string, SavedSeat>;
  /** Sound effects. Off until the player switches them on. */
  sound: boolean;
  /** The first-game tutorial was finished or skipped. */
  tutorialSeen: boolean;
};
