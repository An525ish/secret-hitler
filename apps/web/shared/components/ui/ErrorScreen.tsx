import type { ReactNode } from 'react';
import Link from 'next/link';
import { SuspectMark } from '../art/SuspectMark';
import { cn } from '../../utils/cn';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS } from './Button';

/** Styles a link like a secondary button, for "Back to start" on dead-end pages. */
export const HOME_LINK = cn(BUTTON_BASE, BUTTON_VARIANTS.secondary, BUTTON_SIZES.md);

/**
 * Full-page dead end in the 404's frame: the header, a brass kicker between hairlines, the
 * headline with its last word in foil, what to do next, then `children` (the actions). Static
 * art only, so it still draws when the rest of the app is what broke.
 */
export function ErrorScreen({
  kicker,
  title,
  body,
  children,
}: {
  kicker: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  const cut = title.lastIndexOf(' ') + 1;
  return (
    <div className="overflow-clip">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-6 pt-safe pb-safe lg:px-10">
        <header className="flex items-center justify-between pb-2 lg:pt-6">
          <SuspectMark className="size-10" />
          <Link
            href="/how-to-play"
            className="flex min-h-11 items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            How to play
          </Link>
        </header>

        <main
          id="main"
          className="relative isolate flex flex-1 flex-col items-center justify-center gap-5 py-12 text-center sm:py-16 lg:gap-6"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute top-[38%] left-1/2 -z-10 sunburst [--u:0.45rem] lg:[--u:0.7rem]"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-[-25%] inset-y-0 -z-10 bg-radial from-brass/15 to-transparent to-60%"
          />
          <p className="flex w-full max-w-xs items-center gap-3 font-display text-xs font-bold tracking-[0.4em] text-brass uppercase lg:max-w-sm">
            <span aria-hidden className="h-px flex-1 bg-linear-to-r from-transparent to-brass/80" />
            {kicker}
            <span aria-hidden className="h-px flex-1 bg-linear-to-l from-transparent to-brass/80" />
          </p>
          <h1 className="font-display text-6xl leading-[0.9] font-black tracking-tight text-balance uppercase sm:text-7xl lg:text-8xl">
            {title.slice(0, cut)}
            <span className="foil">{title.slice(cut)}</span>
          </h1>
          <p className="max-w-[28ch] text-lg leading-relaxed font-semibold text-balance text-paper sm:text-xl">
            {body}
          </p>
          <div className="flex w-full max-w-xs flex-col gap-3 pt-2">{children}</div>
        </main>
      </div>
    </div>
  );
}
