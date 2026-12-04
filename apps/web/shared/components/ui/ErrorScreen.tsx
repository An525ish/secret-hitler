import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS } from './Button';

/** Styles a link like a secondary button, for "Back to start" on dead-end pages. */
export const HOME_LINK = cn(BUTTON_BASE, BUTTON_VARIANTS.secondary, BUTTON_SIZES.md);

/** Full-page dead end: what happened, then what to do next. */
export function ErrorScreen({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 pt-safe pb-safe"
    >
      <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
        {title}
      </h1>
      <p className="text-lg text-paper-muted">{body}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </main>
  );
}
