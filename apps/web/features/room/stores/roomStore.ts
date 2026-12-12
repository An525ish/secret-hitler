import { create } from 'zustand';
import type { PeekResult, RoomClosedReason, RoomView } from '@secret-hitler/core';
import { acceptView } from '../utils/acceptView';

type RoomState = {
  view: RoomView | null;
  fresh: boolean;
  closed: RoomClosedReason | null;
  /** The latest `room:peek` before you sit, kept until the first view replaces it. */
  preview: PeekResult | null;
  setView: (next: RoomView) => void;
  expectFresh: () => void;
  setClosed: (reason: RoomClosedReason) => void;
  setPreview: (preview: PeekResult | null) => void;
  reset: () => void;
};

export const useRoomStore = create<RoomState>()((set) => ({
  view: null,
  fresh: true,
  closed: null,
  preview: null,
  setView: (next) =>
    set((s) => {
      const view = acceptView(s.view, next, s.fresh);
      return view === s.view ? s : { view, fresh: false, preview: null };
    }),
  expectFresh: () => set({ fresh: true }),
  setClosed: (closed) => set({ closed }),
  setPreview: (preview) => set({ preview }),
  // Keeps the preview: the connection resets the room as you sit, before the first view.
  reset: () => set({ view: null, fresh: true, closed: null }),
}));
