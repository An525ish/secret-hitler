import { create } from 'zustand';
import type { RoomClosedReason, RoomView } from '@secret-hitler/core';
import { acceptView } from '../utils/acceptView';

type RoomState = {
  view: RoomView | null;
  fresh: boolean;
  closed: RoomClosedReason | null;
  setView: (next: RoomView) => void;
  expectFresh: () => void;
  setClosed: (reason: RoomClosedReason) => void;
  reset: () => void;
};

export const useRoomStore = create<RoomState>()((set) => ({
  view: null,
  fresh: true,
  closed: null,
  setView: (next) =>
    set((s) => {
      const view = acceptView(s.view, next, s.fresh);
      return view === s.view ? s : { view, fresh: false };
    }),
  expectFresh: () => set({ fresh: true }),
  setClosed: (closed) => set({ closed }),
  reset: () => set({ view: null, fresh: true, closed: null }),
}));
