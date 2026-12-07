'use client';

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { HAND_SIZE, type PlayerView } from '@secret-hitler/core';
import { CLOSEUP_COVER, Claims, CloseUp, VoteCloseUp } from '@/features/game';
import { VIEWS } from '../utils/games';
import { Section } from './Section';

/** The Chancellor's three: the President's view with the claim they can't make (3 of 2) dropped. */
const CHANCELLOR: PlayerView = {
  ...VIEWS.claims,
  actions: VIEWS.claims.actions.filter((a) => a.type !== 'claim' || a.liberals < HAND_SIZE),
};

/** Stages in rem: 320 × 568 and 375 × 667 phones, a 1440 × 900 desktop. */
const STAGE = { small: 25.5, phone: 29, desktop: 46.5 } as const;

/** The claims tray rises to at least 128 px (8rem) of content, as `closeUpCover` does. */
const claimsRem = (stage: number) => Math.max(stage * CLOSEUP_COVER.compact.claims, 8);

type TrayProps = { label: string; width: string; rem: number; children: ReactNode };

/**
 * A tray as the game frames it, `rem` tall at a screen's width. A desktop tray is wider than the
 * gallery's column and spills out of both sides of it, centred, rather than scrolling.
 */
function Tray({ label, width, rem, children }: TrayProps) {
  return (
    <figure className="flex flex-col gap-2 self-center">
      <figcaption className="text-xs text-paper-muted">{label}</figcaption>
      <div
        style={{ height: `${rem}rem`, '--cover': 1, '--stage-h': `${rem}rem` } as CSSProperties}
        className={`relative shrink-0 overflow-hidden rounded-card bg-ink-950 @container ${width}`}
      >
        {children}
      </div>
    </figure>
  );
}

/**
 * Dev only: the claim tiles in their own tray on phones, and beside a vote on a desktop (phones
 * never share a tray between a move and claims). Taps go nowhere here.
 */
export function ClaimsGallery() {
  const [ballot, setBallot] = useState<ComponentProps<typeof VoteCloseUp>['pick']>(null);
  const move = (
    <div className="min-w-0 flex-1">
      <VoteCloseUp game={VIEWS.vote} pick={ballot} cast={null} onChoose={setBallot} />
    </div>
  );

  return (
    <Section title="Claims">
      <Tray label="President, 320" width="w-80" rem={claimsRem(STAGE.small)}>
        <CloseUp title="Your claim">
          <Claims game={VIEWS.claims} />
        </CloseUp>
      </Tray>
      <Tray label="Chancellor, 320" width="w-80" rem={claimsRem(STAGE.small)}>
        <CloseUp title="Your claim">
          <Claims game={CHANCELLOR} />
        </CloseUp>
      </Tray>
      <Tray label="President, 375" width="w-[23.4375rem]" rem={claimsRem(STAGE.phone)}>
        <CloseUp title="Your claim">
          <Claims game={VIEWS.claims} />
        </CloseUp>
      </Tray>
      {[VIEWS.claims, CHANCELLOR].map((game, i) => (
        <Tray
          key={i}
          label={`Beside a vote, desktop: ${i === 0 ? 'President' : 'Chancellor'}`}
          width="w-[min(44rem,calc(100vw-2rem))]"
          rem={STAGE.desktop * CLOSEUP_COVER.wide.turn}
        >
          <CloseUp title="Your vote">
            <div className="flex flex-col gap-4 @[40rem]:flex-row @[40rem]:items-center">
              {move}
              <Claims game={game} beside />
            </div>
          </CloseUp>
        </Tray>
      ))}
    </Section>
  );
}
