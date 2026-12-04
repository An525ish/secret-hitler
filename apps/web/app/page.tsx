import Link from 'next/link';
import { HomeActions } from '@/features/room';

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-safe pb-safe">
      <main id="main" className="flex flex-1 flex-col justify-center gap-10 py-10">
        <header className="flex flex-col gap-3">
          <h1 className="font-display text-7xl leading-[0.85] font-black tracking-tight uppercase">
            Secret
            <br />
            <span className="text-fascist">Hitler</span>
          </h1>
          <p className="text-lg text-paper-muted">
            5 to 10 players. Liberals against Fascists. One of you is Hitler.
          </p>
        </header>
        <HomeActions />
        <Link
          href="/how-to-play"
          className="self-center text-paper-muted underline underline-offset-2 hover:text-paper"
        >
          How to play
        </Link>
      </main>
      <footer className="py-4 text-center text-xs text-paper-muted">
        Based on{' '}
        <a href="https://www.secrethitler.com" className="underline underline-offset-2">
          Secret Hitler
        </a>{' '}
        by Goat, Wolf &amp; Cabbage.{' '}
        <a
          href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
          className="underline underline-offset-2"
        >
          CC BY-NC-SA 4.0
        </a>
        . Free, no ads.
      </footer>
    </div>
  );
}
