'use client';

import { useCallback, useState } from 'react';
import type { Orientation } from '../utils/seats';

/**
 * `above`, `left` and `right`: px from the box's edges out to its positioned parent's (the
 * corner row over `stage-box`, the rails beside it).
 */
type StageSize = {
  width: number;
  height: number;
  above: number;
  left: number;
  right: number;
  orientation: Orientation;
};

type Insets = Pick<StageSize, 'above' | 'left' | 'right'>;

/** Same rule as `@container (orientation)`: landscape only when wider than tall. */
const sizeOf = (width: number, height: number, insets: Insets): StageSize => ({
  width,
  height,
  ...insets,
  orientation: width > height ? 'landscape' : 'portrait',
});

const same = (a: StageSize, b: StageSize) =>
  a.width === b.width &&
  a.height === b.height &&
  a.above === b.above &&
  a.left === b.left &&
  a.right === b.right;

/**
 * A box's size, measured once before the first paint and then kept current by one
 * `ResizeObserver`, which reports after layout, so reading the offsets there forces none. Whole
 * pixels, so subpixel jitter never re-renders. Put `ref` on the size container (no padding), so
 * the orientation here matches where CSS seats go.
 */
export function useStageSize<T extends HTMLElement = HTMLDivElement>() {
  const [size, setSize] = useState(() => sizeOf(0, 0, { above: 0, left: 0, right: 0 }));

  const ref = useCallback((el: T | null) => {
    if (!el) return;
    const update = (width: number, height: number) => {
      const [w, h] = [Math.round(width), Math.round(height)];
      const outer = el.offsetParent?.clientWidth ?? w;
      const insets = {
        above: el.offsetTop,
        left: el.offsetLeft,
        right: Math.max(0, outer - el.offsetLeft - w),
      };
      const next = sizeOf(w, h, insets);
      setSize((s) => (same(s, next) ? s : next));
    };
    update(el.clientWidth, el.clientHeight);
    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.contentBoxSize[0];
      if (box) update(box.inlineSize, box.blockSize);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, ...size };
}
