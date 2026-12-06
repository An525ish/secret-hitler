'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = { title: string; children: ReactNode };

/**
 * The tray your move rises in: anchored to the bottom of the stage, `--cover` of its height,
 * the same share the camera frames above. Each close-up sizes its object to `--room`, so nothing
 * scrolls and a lifted ballot or card may rise past the sheet's top edge. It takes focus only
 * from nothing or from a previous close-up, so it never pulls focus out of a dialog, the menu
 * or the log drawer.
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
      className="absolute inset-x-0 bottom-0 z-10 mx-auto flex h-[calc(var(--cover)*100%)] max-w-[44rem] flex-col rounded-t-sheet text-paper outline-none closeup-tray transition-[translate] duration-250 ease-spring starting:translate-y-full"
    >
      <h2 id={titleId} className="shrink-0 tray-title">
        <span className="max-w-[calc(100%-3.5rem)] shrink-0 truncate">{title}</span>
      </h2>
      {/* Only the replay, the one tray whose content can outgrow it, scrolls. */}
      <div className="flex min-h-0 flex-1 flex-col justify-center px-4 pb-2 has-[section]:justify-start has-[section]:overflow-y-auto has-[section]:overscroll-contain">
        {children}
      </div>
    </section>
  );
}
