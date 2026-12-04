import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlayerId } from '@secret-hitler/core';

export type SavedSeat = { playerId: PlayerId; token: string };

type IdentityState = {
  name: string;
  avatar: number;
  /** Seat tokens by room code: a capability to reclaim that seat after a refresh. */
  seats: Record<string, SavedSeat>;
  /** Room the player confirmed their name for in this tab. Not persisted. */
  confirmedFor: string | null;
  /** Sound effects. Off until the player switches them on. */
  sound: boolean;
  /** The first-game tutorial was finished or skipped. */
  tutorialSeen: boolean;
  setProfile: (name: string, avatar: number) => void;
  setSound: (on: boolean) => void;
  markTutorialSeen: () => void;
  confirmFor: (code: string | null) => void;
  saveSeat: (code: string, seat: SavedSeat) => void;
  forgetSeat: (code: string) => void;
};

export const useIdentity = create<IdentityState>()(
  persist(
    (set) => ({
      name: '',
      avatar: 0,
      seats: {},
      confirmedFor: null,
      sound: false,
      tutorialSeen: false,
      setProfile: (name, avatar) => set({ name, avatar }),
      setSound: (sound) => set({ sound }),
      markTutorialSeen: () => set({ tutorialSeen: true }),
      confirmFor: (confirmedFor) => set({ confirmedFor }),
      saveSeat: (code, seat) => set((s) => ({ seats: { ...s.seats, [code]: seat } })),
      forgetSeat: (code) =>
        set((s) => ({
          seats: Object.fromEntries(Object.entries(s.seats).filter(([c]) => c !== code)),
        })),
    }),
    {
      name: 'secret-hitler:identity',
      version: 1,
      partialize: ({ name, avatar, seats, sound, tutorialSeen }) => ({
        name,
        avatar,
        seats,
        sound,
        tutorialSeen,
      }),
    },
  ),
);

// Without localStorage (server render) zustand skips persistence and `.persist` is undefined.
const persistApi = (): typeof useIdentity.persist | undefined =>
  typeof window === 'undefined' ? undefined : useIdentity.persist;

const subscribeHydration = (onDone: () => void) =>
  persistApi()?.onFinishHydration(onDone) ?? (() => {});

/**
 * False during SSR and the hydration render, true after. Gate any UI that reads the
 * persisted values on this, or the server and client HTML won't match.
 */
export function useIdentityHydrated(): boolean {
  return useSyncExternalStore(
    subscribeHydration,
    () => persistApi()?.hasHydrated() ?? false,
    () => false,
  );
}
