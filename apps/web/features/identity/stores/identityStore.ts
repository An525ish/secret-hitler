import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AVATAR_COUNT } from '@secret-hitler/core';
import type { PersistedIdentity, SavedSeat } from '../types';
import { migrateIdentity } from '../utils/migrateIdentity';
import { newSeatToken } from '../utils/seatToken';

type IdentityState = PersistedIdentity & {
  /** Room the player confirmed their name for in this tab. Not persisted. */
  confirmedFor: string | null;
  setProfile: (name: string, avatar: number) => void;
  setSound: (on: boolean) => void;
  markTutorialSeen: () => void;
  confirmFor: (code: string | null) => void;
  saveSeat: (code: string, seat: SavedSeat) => void;
  forgetSeat: (code: string) => void;
  /** This room's seat token, made and saved now if there is none yet. */
  seatTokenFor: (code: string) => string;
};

export const useIdentity = create<IdentityState>()(
  persist(
    (set, get) => ({
      name: '',
      avatar: Math.floor(Math.random() * AVATAR_COUNT),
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
      seatTokenFor: (code) => {
        const saved = get().seats[code]?.token;
        if (saved) return saved;
        const token = newSeatToken();
        set((s) => ({ seats: { ...s.seats, [code]: { token } } }));
        return token;
      },
    }),
    {
      name: 'secret-hitler:identity',
      version: 2,
      migrate: migrateIdentity,
      partialize: ({ name, avatar, seats, sound, tutorialSeen }): PersistedIdentity => ({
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

// Every write saves the whole identity, so a tab holding an old copy would erase the seats
// another tab saved since. Load theirs as soon as it lands.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    const api = persistApi();
    if (api && e.key === api.getOptions().name) void api.rehydrate();
  });
}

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
