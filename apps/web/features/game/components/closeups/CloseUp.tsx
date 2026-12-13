'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

type Props = {
  title: string;
  /** Lets the player lower the tray to its title row and raise it again (the replay). */
  lower?: { hidden: boolean; onToggle: () => void; label: string } | undefined;
  children: ReactNode;
};

/**
 * The tray your move rises in: anchored to the bottom of the stage, `--cover` of its height,
 * the same share the camera frames above. A lacquer panel with a stepped brass crown, its title
 * engraved in a plate on the crown, 0.75rem clear of the content. Each close-up sizes its
 * object to `--room` and sits at the foot, its line over it, so nothing scrolls, the object is
 * by the caption's button and only a held card stands up past the plate. It
 * takes focus only from nothing or from a previous close-up, so it never pulls focus out of a
 * dialog, the menu or the log panel. A tray that lowers does it from its crown (the title plate
 * shows which way); lowered, its content stays mounted (and its place in it) but hidden and inert.
 */
export function CloseUp({ title, lower, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const hidden = lower?.hidden ?? false;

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
      className="absolute inset-x-0 bottom-0 z-10 mx-auto flex h-[calc(var(--cover)*100%)] max-w-[44rem] flex-col text-paper outline-none closeup-tray transition-[translate,height] duration-250 ease-spring starting:translate-y-full"
    >
      {lower && (
        <button
          type="button"
          onClick={lower.onToggle}
          aria-expanded={!hidden}
          aria-controls={bodyId}
          aria-label={`${hidden ? 'Show' : 'Hide'} ${lower.label}`}
          className="peer absolute top-0 left-(--crown-l) z-1 h-(--tray-head) w-(--crown) rounded-t-sm outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper"
        />
      )}
      <h2
        id={titleId}
        className="shrink-0 tray-title peer-hover:[&>span]:brightness-110 peer-active:[&>span]:brightness-95"
      >
        <span>
          {title}
          {lower &&
            (hidden ? (
              <ChevronUp aria-hidden className="-mr-1 ml-1 inline size-3.5 align-[-0.2em]" />
            ) : (
              <ChevronDown aria-hidden className="-mr-1 ml-1 inline size-3.5 align-[-0.2em]" />
            ))}
        </span>
      </h2>
      {/*
        Only the replay, the one tray whose content can outgrow it, scrolls. Anything else that
        outgrows `--room` spills toward the caption, never up over the title plate.
      */}
      <div
        id={bodyId}
        inert={hidden}
        className={cn(
          'flex min-h-0 flex-1 flex-col justify-end-safe px-4 pb-(--tray-pb) has-[section]:justify-start has-[section]:overflow-y-auto has-[section]:overscroll-contain',
          hidden && 'invisible',
        )}
      >
        {children}
      </div>
    </section>
  );
}
