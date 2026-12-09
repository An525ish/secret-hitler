'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = { title: string; children: ReactNode };

/**
 * The tray your move rises in: anchored to the bottom of the stage, `--cover` of its height,
 * the same share the camera frames above. A lacquer panel with a stepped brass crown, its title
 * engraved in a plate on the crown, 0.75rem clear of the content. Each close-up sizes its
 * object to `--room` and sits at the foot, its line over it, so nothing scrolls, the object is
 * by the caption's button and only a held card stands up past the plate. It
 * takes focus only from nothing or from a previous close-up, so it never pulls focus out of a
 * dialog, the menu or the log panel.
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
      className="absolute inset-x-0 bottom-0 z-10 mx-auto flex h-[calc(var(--cover)*100%)] max-w-[44rem] flex-col text-paper outline-none closeup-tray transition-[translate] duration-250 ease-spring starting:translate-y-full"
    >
      <h2 id={titleId} className="shrink-0 tray-title">
        <span>{title}</span>
      </h2>
      {/*
        Only the replay, the one tray whose content can outgrow it, scrolls. Anything else that
        outgrows `--room` spills toward the caption, never up over the title plate.
      */}
      <div className="flex min-h-0 flex-1 flex-col justify-end-safe px-4 pb-(--tray-pb) has-[section]:justify-start has-[section]:overflow-y-auto has-[section]:overscroll-contain">
        {children}
      </div>
    </section>
  );
}
