'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = { title: string; children: ReactNode };

/**
 * The tray your move rises in: anchored to the bottom of the stage, `--cover` of its height,
 * the same share the camera frames above. It takes focus only from nothing or from a previous
 * close-up, so it never pulls focus out of a dialog, the menu or the log drawer.
 */
export function CloseUp({ title, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();

  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body || active.closest('[data-closeup]')) {
      ref.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-closeup
      className="absolute inset-x-0 bottom-0 z-10 mx-auto flex h-[calc(var(--cover)*100%)] max-w-[44rem] flex-col rounded-t-sheet border-t border-ink-700 bg-ink-900 text-paper shadow-sheet transition-[translate] duration-250 ease-spring starting:translate-y-full"
    >
      <h2
        id={titleId}
        className="shrink-0 px-4 pt-3 pb-2 text-center font-display text-base font-bold tracking-wide uppercase"
      >
        {title}
      </h2>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-3">
        {children}
      </div>
    </section>
  );
}
