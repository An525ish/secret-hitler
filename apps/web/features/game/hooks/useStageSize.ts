'use client';

import { useCallback, useState } from 'react';
import type { Orientation } from '../utils/seats';

type StageSize = { width: number; height: number; orientation: Orientation };

/** Same rule as `@container (orientation)`: landscape only when wider than tall. */
const sizeOf = (width: number, height: number): StageSize => ({
  width,
  height,
  orientation: width > height ? 'landscape' : 'portrait',
});

/**
 * The stage box, measured before the first paint and kept current by a `ResizeObserver`. Put
 * `ref` on the size container (no padding), so the orientation here matches where CSS seats go.
 */
export function useStageSize<T extends HTMLElement = HTMLDivElement>() {
  const [size, setSize] = useState(() => sizeOf(0, 0));

  const ref = useCallback((el: T | null) => {
    if (!el) return;
    const update = (width: number, height: number) =>
      setSize((s) => (s.width === width && s.height === height ? s : sizeOf(width, height)));
    update(el.clientWidth, el.clientHeight);
    const observer = new ResizeObserver(([entry]) =>
      update(entry.contentRect.width, entry.contentRect.height),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, ...size };
}
