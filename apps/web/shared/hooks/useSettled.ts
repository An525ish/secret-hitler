'use client';

import { useState } from 'react';
import { settle } from '../utils/settled';

/** The settled mark of `count` (see `settle`), starting from `initial` if that is lower. */
export function useSettled(count: number, initial: number = count): number {
  const [settled, setSettled] = useState(() => settle(initial, count));
  const next = settle(settled, count);
  if (next !== settled) setSettled(next);
  return next;
}
