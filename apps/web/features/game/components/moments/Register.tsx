'use client';

import { useEffect, type CSSProperties } from 'react';
import type { Policy, PlayerView } from '@secret-hitler/core';
import { InsigniaSvg } from '@/shared/components/art';
import { PolicyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { cue } from '../../utils/cue';
import type { Moment } from '../../utils/moments';
import { registerFor } from '../../utils/register';
import { FlapHeadline, flapDoneMs } from './FlapHeadline';
import { RegisterTracks } from './RegisterTracks';

type Props = { moment: Extract<Moment, { kind: 'enact' }>; game: PlayerView };

/** The sheet lands before the headline starts to turn. */
const HEADLINE_AT_MS = 450;

/** The edition's ink and its picture's ground: lapis and stripes, oxblood and dots. */
const MOOD: Record<Policy, { press: string; surface: string }> = {
  liberal: { press: '[--press:var(--color-liberal-deep)]', surface: 'surface-liberal' },
  fascist: { press: '[--press:var(--color-fascist-deep)]', surface: 'surface-fascist' },
};

const at = (ms: number) => ({ '--at': `${ms}ms` }) as CSSProperties;

/**
 * The enactment as the Assembly Register's front page, on cream newsprint inked in the
 * policy's colour. One beat at a time: the sheet drops in, the headline flaps in naming the
 * government (one soft rattle as it starts), the policy stamps in as the lead picture (chaos
 * adds its own stamp), then the power it hands the President and its slot on the tracks.
 * Phones stack it; a wide sheet sets the picture beside the headline.
 */
export function Register({ moment, game }: Props) {
  const { edition, dateline, headline, liberal, fascist, power } = registerFor(game, moment);
  const { label, icon: Emblem } = ROLE_META[moment.policy];
  const mood = MOOD[moment.policy];
  const stampAt = flapDoneMs(headline, HEADLINE_AT_MS);

  useEffect(() => {
    const timer = setTimeout(() => cue('flap'), HEADLINE_AT_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <article
      className={cn(
        'flex max-h-full w-full max-w-[58rem] flex-col gap-[clamp(0.5rem,1.8dvh,1.25rem)] overflow-hidden px-[clamp(1rem,4.5cqi,2.5rem)] py-[clamp(0.875rem,3dvh,2rem)] register-paper register-drop @container',
        mood.press,
      )}
    >
      <header className="flex flex-col gap-[clamp(0.25rem,1dvh,0.5rem)]">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-typewriter text-[0.625rem] tracking-[0.14em] text-ink-700 uppercase @2xl:text-xs">
          <span>No. {edition}</span>
          <span>{dateline}</span>
        </p>
        <div aria-hidden className="register-rule" />
        <p className="text-center font-headline text-[length:min(4rem,7.6cqi)] leading-[1.05] font-black tracking-[-0.01em] whitespace-nowrap">
          The Assembly Register
        </p>
        <div aria-hidden className="flex items-center gap-2 text-(--press)">
          <span className="h-px flex-1 bg-current" />
          <Emblem className="size-[clamp(0.875rem,3.5cqi,1.25rem)]" />
          <span className="h-px flex-1 bg-current" />
        </div>
      </header>

      <div className="flex min-h-0 flex-col gap-[clamp(0.5rem,1.8dvh,1.25rem)] @2xl:grid @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:items-center @2xl:gap-8">
        <div className="contents @2xl:col-start-2 @2xl:row-start-1 @2xl:flex @2xl:flex-col @2xl:gap-6">
          <FlapHeadline
            text={headline}
            startMs={HEADLINE_AT_MS}
            accent={label}
            className="order-1"
          />
          {power && (
            <p
              style={at(stampAt + 300)}
              className="order-3 flex items-center justify-center gap-3 border-y border-(--press)/40 py-[clamp(0.375rem,1.2dvh,0.75rem)] register-rise"
            >
              <InsigniaSvg name={power.name} className="size-[clamp(2rem,9cqi,3.25rem)] shrink-0" />
              <span className="min-w-0 font-headline text-[length:clamp(0.9375rem,4.4cqi,1.625rem)] leading-tight font-bold text-balance italic">
                {power.line}
              </span>
            </p>
          )}
        </div>

        <figure
          className={cn(
            'relative isolate order-2 grid shrink-0 place-items-center overflow-hidden rounded-[0.15rem] border-2 px-8 py-[clamp(0.5rem,1.8dvh,1.75rem)] @2xl:col-start-1 @2xl:row-start-1 @2xl:px-10 @2xl:py-8',
            mood.surface,
          )}
        >
          <span aria-hidden className="absolute top-1/2 left-1/2 -z-10 sunburst [--u:0.4rem]" />
          <Emblem className="absolute top-1/2 left-1/2 -z-10 h-[130%] -translate-1/2 text-paper/8" />
          <div className="-rotate-3">
            <div style={at(stampAt)} className="register-stamp">
              <PolicyCard
                policy={moment.policy}
                size="fluid"
                className="[--card-w:clamp(3.75rem,12dvh,8rem)] @2xl:[--card-w:clamp(7rem,min(28dvh,21cqi),12.5rem)]"
              />
            </div>
          </div>
          {moment.chaos && (
            <span className="absolute top-[10%] right-[5%] rotate-[-12deg]">
              <span
                style={at(stampAt + 260)}
                className="text-[length:clamp(1.125rem,6.5cqi,2.25rem)] font-bold register-chaos register-stamp"
              >
                <span>Chaos</span>
              </span>
            </span>
          )}
        </figure>
      </div>

      <RegisterTracks
        liberal={liberal}
        fascist={fascist}
        policy={moment.policy}
        powers={game.board.powers}
        stampAt={stampAt + 420}
      />
    </article>
  );
}
