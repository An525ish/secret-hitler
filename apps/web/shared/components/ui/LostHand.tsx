'use client';

import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import type { Policy } from '@secret-hitler/core';
import { InsigniaSvg, type InsigniaName } from '../art/Insignia';
import { CARD, PolicyArtDefs, PolicyBackArt, PolicyFaceArt } from '../art/PolicyArt';
import { SuspectMark } from '../art/SuspectMark';
import { cn } from '../../utils/cn';

const OPENING = 'The President drew three cards. None of them is this page.';

type Excuse = { stamp: string; art: InsigniaName | 'suspect'; line: string };

/** What the face-down card turns out to be: a new excuse each time it's turned over. */
const EXCUSES: readonly [Excuse, ...Excuse[]] = [
  { stamp: 'Missing', art: 'suspect', line: 'Missing. Last seen at this link.' },
  { stamp: 'Vetoed', art: 'veto', line: "Vetoed. The Chancellor didn't want it either." },
  { stamp: 'Redacted', art: 'investigate', line: 'Investigated. The file is redacted.' },
  { stamp: 'Executed', art: 'execution', line: "Executed. It wasn't Hitler." },
];

const MEDALLION: Record<Policy, string> = {
  liberal: 'fill-liberal-deep',
  fascist: 'fill-fascist-deep',
};

/** A 5:7 card drawn from the policy art, `p` prefixing its ids. */
function CardSvg({ draw }: { draw: (p: string) => ReactNode }) {
  const p = `lost-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <span className="block aspect-5/7 overflow-hidden rounded-card shadow-card">
      <svg
        aria-hidden
        focusable="false"
        viewBox={`0 0 ${CARD.width} ${CARD.height}`}
        className="block size-full"
      >
        <PolicyArtDefs p={p} />
        {draw(p)}
      </svg>
    </span>
  );
}

/** A foil digit centred on the card's medallion at `cy`. */
function Digit({ p, digit, cy }: { p: string; digit: string; cy: number }) {
  return (
    <text
      x={25}
      y={cy + 7.6}
      textAnchor="middle"
      fontSize={22}
      fill={`url(#${p}-foil)`}
      className="font-display font-black"
    >
      {digit}
    </text>
  );
}

/** A policy face with a 4 struck where its glyph sits; the pattern and name plate stay. */
function Four({ policy }: { policy: Policy }) {
  return (
    <CardSvg
      draw={(p) => (
        <>
          <PolicyFaceArt p={p} policy={policy} detail="full" />
          <circle cx={25} cy={29} r={10.8} className={MEDALLION[policy]} />
          <Digit p={p} digit="4" cy={29} />
        </>
      )}
    />
  );
}

/** The lacquer back with a 0 on its seal. */
function Zero() {
  return (
    <CardSvg
      draw={(p) => (
        <>
          <PolicyBackArt p={p} />
          <circle
            cx={25}
            cy={35}
            r={11}
            className="fill-ink-950 stroke-brass/70"
            strokeWidth={0.8}
          />
          <Digit p={p} digit="0" cy={35} />
        </>
      )}
    />
  );
}

/** The 0's other side: a paper dossier card, its art under a red rubber stamp. */
function ExcuseCard({ excuse }: { excuse: Excuse }) {
  return (
    <span className="@container relative grid aspect-5/7 rotate-y-180 place-items-center overflow-hidden rounded-card ballot-paper">
      <span aria-hidden className="absolute inset-[6%] rounded-[0.3rem] border border-ink-950/20" />
      <span className="mb-[22%] block w-[60%]">
        {excuse.art === 'suspect' ? (
          <SuspectMark className="block size-full" />
        ) : (
          <InsigniaSvg name={excuse.art} className="block size-full" />
        )}
      </span>
      <span className="absolute inset-x-0 bottom-[13%] flex justify-center">
        <span className="stamp text-[10.5cqw] font-bold text-fascist-deep">{excuse.stamp}</span>
      </span>
    </span>
  );
}

/** Dealt onto the table once, one after another. */
function Dealt({ order, children }: { order: number; children: ReactNode }) {
  return (
    <div
      style={{ transitionDelay: `${150 + order * 140}ms` } as CSSProperties}
      className="w-[clamp(6.25rem,27vw,9.5rem)] transition-[translate,opacity] duration-500 ease-spring starting:translate-y-12 starting:opacity-0 lg:w-[clamp(10rem,min(14.5vw,28dvh),16rem)]"
    >
      {children}
    </div>
  );
}

function hintFor(turns: number): string {
  if (turns % 2) return 'Tap to turn it back';
  return turns ? 'Tap again for another excuse' : 'Tap the 0';
}

/**
 * The 404 hand: a Liberal 4, the face-down 0 and a Fascist 4. Each time the 0 is turned over it's
 * a new excuse; turning it back hides it. Phones stack the hand over `heading`, the line and
 * `actions`; wide screens set the hand on the left and the words beside it.
 */
export function LostHand({ heading, actions }: { heading: ReactNode; actions: ReactNode }) {
  const [turns, setTurns] = useState(0);
  const up = turns % 2 === 1;
  // Moves on only as the card starts to turn up, while its face is still hidden.
  const excuse = EXCUSES[Math.floor(Math.max(0, turns - 1) / 2) % EXCUSES.length] ?? EXCUSES[0];

  return (
    <div className="grid w-full items-center gap-12 lg:h-full lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:gap-10">
      <div className="relative isolate flex flex-col items-center gap-6 lg:h-full lg:justify-center lg:gap-10">
        <span
          aria-hidden
          className="pointer-events-none absolute top-[42%] left-1/2 -z-10 sunburst [--u:0.45rem] lg:top-1/2 lg:[--u:1rem]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-[-25%] inset-y-[-15%] -z-10 bg-radial from-brass/15 to-transparent to-70%"
        />
        <div className="flex items-end justify-center pt-4">
          <Dealt order={0}>
            <div className="translate-x-[16%] translate-y-[10%] -rotate-10">
              <Four policy="liberal" />
            </div>
          </Dealt>
          <Dealt order={1}>
            <button
              type="button"
              aria-label="Turn over the face-down card"
              aria-pressed={up}
              onClick={() => setTurns((n) => n + 1)}
              className="relative z-10 block w-full cursor-pointer rounded-card perspective-normal transition-transform duration-150 hover:-translate-y-2 active:scale-97"
            >
              <span
                className={cn(
                  'grid transition-transform duration-500 ease-spring transform-3d *:col-start-1 *:row-start-1 *:backface-hidden',
                  up && 'rotate-y-180',
                )}
              >
                <Zero />
                <ExcuseCard excuse={excuse} />
              </span>
            </button>
          </Dealt>
          <Dealt order={2}>
            <div className="-translate-x-[16%] translate-y-[10%] rotate-10">
              <Four policy="fascist" />
            </div>
          </Dealt>
        </div>
        <p
          aria-hidden
          className="font-display text-xs font-bold tracking-[0.3em] text-brass uppercase"
        >
          {hintFor(turns)}
        </p>
      </div>

      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:gap-6 lg:text-left">
        {heading}
        <p
          role="status"
          className="min-h-[2lh] max-w-[28ch] text-lg leading-relaxed font-semibold text-balance text-paper sm:text-xl lg:text-2xl"
        >
          {up ? excuse.line : OPENING}
        </p>
        {actions}
      </div>
    </div>
  );
}
