'use client';

import { useEffect, type CSSProperties } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { PolicyCard, Track } from '@/shared/components/ui';
import { cue } from '../../utils/cue';
import type { Moment } from '../../utils/moments';
import { registerFor } from '../../utils/register';
import { FlapHeadline, flapDoneMs } from './FlapHeadline';

type Props = { moment: Extract<Moment, { kind: 'enact' }>; game: PlayerView };

/** The masthead settles before the headline starts to turn. */
const HEADLINE_AT_MS = 450;

/**
 * The enactment as the Assembly Register's front page: masthead, dateline, the headline ticking
 * in on split-flap letters (one soft rattle as it starts), then the enacted policy beside both
 * tracks as they now stand, its own slot stamping in. Columns of 5 and 6 parts give both boards
 * the same slot, so they stand the same height.
 */
export function Register({ moment, game }: Props) {
  const { dateline, headline, liberal, fascist } = registerFor(game, moment);
  const tracksAt = flapDoneMs(headline, HEADLINE_AT_MS);
  const stampFrom = (party: typeof moment.policy, count: number) =>
    moment.policy === party ? count - 1 : count;

  useEffect(() => {
    const timer = setTimeout(() => cue('flap'), HEADLINE_AT_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4 px-5 py-6 text-center transition-[opacity,translate] duration-500 ease-spring deco-frame starting:translate-y-6 starting:opacity-0 @3xl:gap-6 @3xl:px-10 @3xl:py-8">
      <div className="flex w-full flex-col items-center gap-2">
        <p className="font-headline text-[length:clamp(1.5rem,6.5cqi,2.5rem)] leading-none font-black tracking-[0.04em] text-balance uppercase foil">
          The Assembly Register
        </p>
        <div aria-hidden className="w-full brass-rule" />
        <p className="font-typewriter text-sm tracking-[0.18em] text-paper-muted uppercase">
          {dateline}
        </p>
      </div>
      <FlapHeadline text={headline} startMs={HEADLINE_AT_MS} />
      <div
        style={
          {
            transitionDelay: `${tracksAt}ms`,
            '--stamp-delay': `${tracksAt + 200}ms`,
          } as CSSProperties
        }
        className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 transition-opacity duration-300 starting:opacity-0 motion-reduce:delay-0! @3xl:grid-cols-[auto_minmax(0,5fr)_minmax(0,6fr)]"
      >
        <PolicyCard policy={moment.policy} size="sm" className="row-span-2 @3xl:row-span-1" />
        <Track
          party="liberal"
          enacted={liberal}
          stampFrom={stampFrom('liberal', liberal)}
          compact
        />
        <Track
          party="fascist"
          enacted={fascist}
          stampFrom={stampFrom('fascist', fascist)}
          powers={game.board.powers}
          vetoUnlocked={game.board.vetoUnlocked}
          compact
        />
      </div>
    </div>
  );
}
