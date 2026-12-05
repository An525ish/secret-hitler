'use client';

import { lazy, Suspense, type ComponentProps } from 'react';

const FilmStrip = lazy(() => import('./FilmStrip').then((m) => ({ default: m.FilmStrip })));

/** The film strip, loaded only once a game ends: the phone tray and the TV band. */
export function Replay(props: ComponentProps<typeof FilmStrip>) {
  return (
    <Suspense
      fallback={<p className="text-center text-sm text-paper-muted">Getting the replay.</p>}
    >
      <FilmStrip {...props} />
    </Suspense>
  );
}
