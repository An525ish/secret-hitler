import { create } from 'zustand';

export type ToastTone = 'info' | 'error';
export type ToastItem = { id: number; message: string; tone: ToastTone };

const TOAST_MS = 4000;
const MAX_TOASTS = 3;

type ToastState = { items: ToastItem[]; dismiss: (id: number) => void };

let nextId = 1;

export const useToasts = create<ToastState>()((set) => ({
  items: [],
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

/** Never pass secret info here: toasts are visible to anyone looking at the screen. */
export function toast(message: string, tone: ToastTone = 'info'): void {
  const id = nextId++;
  useToasts.setState((s) => ({ items: [...s.items, { id, message, tone }].slice(-MAX_TOASTS) }));
  setTimeout(() => useToasts.getState().dismiss(id), TOAST_MS);
}
