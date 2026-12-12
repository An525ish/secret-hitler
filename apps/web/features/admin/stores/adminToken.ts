import { useSyncExternalStore } from 'react';

/** sessionStorage: the token goes when the tab closes, and no other site or tab can read it. */
const KEY = 'secret-hitler:admin-token';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** `undefined` until the browser has been read (server render and hydration). */
export function useAdminToken(): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(KEY),
    () => undefined,
  );
}

export function setAdminToken(token: string | null): void {
  if (token) sessionStorage.setItem(KEY, token);
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}
