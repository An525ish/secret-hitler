'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { dragOffset, isSwipeUp } from '../utils/swipe';

/**
 * Spread `handlers` on a wrapper; pointer events bubble up from the child (PeekGuard keeps
 * the pointer captured while held, so a hold-then-flick still lands here).
 */
export function useSwipeUp(onSwipe: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [offset, setOffset] = useState(0);

  const end = (e: PointerEvent) => {
    const from = start.current;
    start.current = null;
    setOffset(0);
    if (from && isSwipeUp(e.clientX - from.x, e.clientY - from.y)) onSwipe();
  };

  return {
    offset,
    dragging: offset !== 0,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        start.current = { x: e.clientX, y: e.clientY };
      },
      onPointerMove: (e: PointerEvent) => {
        if (start.current) setOffset(dragOffset(e.clientY - start.current.y));
      },
      onPointerUp: end,
      onPointerCancel: () => {
        start.current = null;
        setOffset(0);
      },
    },
  };
}
