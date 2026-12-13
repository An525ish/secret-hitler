import type { ReactNode } from 'react';
import Link from 'next/link';
import { Chamber, SuspectMark } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import type { NoticeChamber } from '../utils/noticeChamber';
import { RoomCodeBoard } from './lobby/RoomCodeBoard';

type Props = {
  code: string;
  chamber: NoticeChamber;
  /** The card's plate, the page's headline. Without one the screen is still connecting. */
  title?: string;
  body?: string;
  /** The way out: buttons or links, the primary one first. */
  children?: ReactNode;
};

/**
 * The room with the lights out: the join screen's header, code and chamber, dimmed, with what
 * happened on a lacquer card. Phones: code, chamber, then the card in the thumb zone. Desktop:
 * code and chamber on the left, the card on the right, where the join form stands. Without a
 * `title` it's the screen a direct link shows before the identity store hydrates: the same
 * frame, no card, so the join screen or the lobby replaces it without a jump.
 */
export function RoomNotice({ code, chamber, title, body, children }: Props) {
  const busy = title === undefined;
  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:col-span-2 lg:px-10 lg:pt-6">
        <SuspectMark className="size-10" />
        <div className="flex items-center gap-2">
          <Link
            href="/how-to-play"
            className="flex min-h-11 items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            How to play
          </Link>
          {/* The sound toggle's place on the screen that follows. */}
          {busy && <span aria-hidden className="size-11 shrink-0" />}
        </div>
      </header>

      <main
        id="main"
        aria-busy={busy || undefined}
        className="flex flex-col lg:col-span-2 lg:grid lg:min-h-0 lg:grid-cols-subgrid"
      >
        <div className="flex flex-col lg:min-h-0 lg:pt-2">
          <RoomCodeBoard
            code={code}
            as={busy ? 'h1' : 'p'}
            caption={busy ? '\u00a0' : null}
            className="px-5"
          />
          <Chamber
            {...chamber}
            className={cn(
              '-mt-2 w-full sm:h-[44dvh] sm:max-h-[32rem] lg:mt-0 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1',
              // A phone keeps the card's way out on screen: the chamber takes what's left.
              busy
                ? 'h-[38dvh] max-h-[26rem] min-h-56'
                : 'h-[clamp(9rem,100dvh_-_28rem,26rem)] opacity-55',
            )}
          />
        </div>

        {busy ? (
          <p role="status" className="sr-only">
            Connecting to room {code}…
          </p>
        ) : (
          <div className="px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:flex lg:min-h-0 lg:items-center lg:justify-center lg:overflow-y-auto lg:px-10 lg:py-6">
            <section className="relative flex flex-col record-sheet transition-[translate,opacity] delay-200 duration-250 ease-spring [--crown:clamp(12rem,60%,15rem)] starting:translate-y-4 starting:opacity-0 sm:mx-auto sm:max-w-lg lg:w-full lg:max-w-md 2xl:max-w-lg">
              <h1 className="shrink-0 tray-title">
                <span>{title}</span>
              </h1>
              <div className="flex flex-col gap-6 px-5 pt-1 pb-6 sm:px-8 sm:pb-8">
                {body && (
                  <p className="text-center text-lg leading-relaxed font-semibold text-balance text-paper">
                    {body}
                  </p>
                )}
                <div className="flex flex-col gap-3">{children}</div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
