import { ViewTransition } from 'react';
import Link from 'next/link';
import { HomeActions, LandingChamber, LandingSound } from '@/features/room/home';
import { SuspectMark } from '@/shared/components/art';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import {
  organizationJsonLd,
  siteNavigationJsonLd,
  webAppJsonLd,
  websiteJsonLd,
} from '@/shared/constants/seo';
import { HEADER_TRANSITION, sessionPart } from '@/shared/utils/viewTransitions';

const FACTS = ['5 to 10 players', 'One phone each'];

/** "SECRET" tracked wide between gold rules over "HITLER" in red enamel; reads as one name. */
function Wordmark() {
  return (
    <h1
      id="wordmark"
      className="relative flex flex-col items-center overflow-hidden px-[0.05em] pb-[0.04em] font-display text-[clamp(4.25rem,21vw,6.5rem)] leading-[0.92] uppercase foil-sheen lg:text-[clamp(6.5rem,9.5vw,11rem)]"
    >
      <span className="flex w-full items-center gap-[0.5em] text-[0.26em] leading-[1.3] font-bold tracking-[0.5em] text-paper">
        <span aria-hidden className="h-px flex-1 bg-linear-to-r from-transparent to-brass/80" />
        <span className="-mr-[0.5em]">Secret</span>
        <span aria-hidden className="h-px flex-1 bg-linear-to-l from-transparent to-brass/80" />
      </span>{' '}
      <span className="font-black tracking-[0.05em] enamel">Hitler</span>
    </h1>
  );
}

/** Small-caps facts separated by gold diamonds. */
function Facts() {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-display text-xs font-semibold tracking-[0.2em] text-brass uppercase">
      {FACTS.map((fact, i) => (
        <li key={fact} className="flex items-center gap-3">
          {i > 0 && <span aria-hidden className="size-1 rotate-45 bg-brass/70" />}
          {fact}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:overflow-hidden">
      <JsonLd
        data={[organizationJsonLd(), websiteJsonLd(), webAppJsonLd(), siteNavigationJsonLd()]}
      />
      <ViewTransition {...HEADER_TRANSITION}>
        <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:col-span-2 lg:px-10 lg:pt-6">
          <SuspectMark className="size-10" />
          <div className="flex items-center gap-2">
            <Link
              href="/how-to-play"
              className="flex min-h-11 items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline"
            >
              How to play
            </Link>
            <LandingSound />
          </div>
        </header>
      </ViewTransition>

      <main
        id="main"
        className="flex flex-col lg:col-span-2 lg:grid lg:min-h-0 lg:grid-cols-subgrid"
      >
        <section aria-labelledby="wordmark" className="flex flex-col lg:min-h-0">
          <LandingChamber className="-mt-4 h-[42dvh] max-h-[26rem] min-h-64 w-full sm:h-[46dvh] sm:max-h-[32rem] lg:mt-0 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1" />
          <div
            style={sessionPart('landing-title', 'above')}
            className="flex flex-col items-center gap-4 px-5 pt-2 text-center lg:order-first lg:pt-2"
          >
            <Wordmark />
            <p className="max-w-[32ch] text-base text-balance text-paper-muted lg:text-lg">
              Pass laws, cast votes, lie to your friends. One of you is secretly Hitler.
            </p>
            <Facts />
          </div>
        </section>

        <div
          style={sessionPart('landing-form', 'right')}
          className="px-5 pt-8 lg:flex lg:min-h-0 lg:items-center lg:justify-center lg:overflow-y-auto lg:px-10 lg:py-6"
        >
          <div className="sm:mx-auto sm:max-w-lg sm:p-8 sm:deco-frame lg:w-full lg:max-w-md 2xl:max-w-lg 2xl:p-10">
            <HomeActions />
          </div>
        </div>
      </main>

      <footer
        style={sessionPart('landing-footer', 'right')}
        className="px-5 py-6 text-center text-xs text-paper-muted lg:col-start-2 lg:px-10 lg:pt-2"
      >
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
        . Music from the official Secret Hitler trailer. Free, no ads.
      </footer>
    </div>
  );
}
