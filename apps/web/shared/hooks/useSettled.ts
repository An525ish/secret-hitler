'use client';

import { useState } from 'react';
import { settle, ticked } from '../utils/settled';

/** The settled mark of `count` (see `settle`), starting from `initial` if that is lower. */
export function useSettled(count: number, initial: number = count): number {
  const [settled, setSettled] = useState(() => settle(initial, count));
  const next = settle(settled, count);
  if (next !== settled) setSettled(next);
  return next;
}

/** How many times `count` has changed while on screen: 0 for the count it appeared with. */
export function useTicks(count: number): number {
  const [state, setState] = useState(() => ({ count, ticks: 0 }));
  const next = ticked(state, count);
  if (next !== state) setState(next);
  return next.ticks;
}
