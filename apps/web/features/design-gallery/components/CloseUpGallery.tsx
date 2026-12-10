'use client';

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { Vote } from '@secret-hitler/core';
import {
  Claims,
  CloseUp,
  coverFor,
  HandCloseUp,
  InvestigationCloseUp,
  PeekCloseUp,
  VetoCloseUp,
  VoteCloseUp,
} from '@/features/game';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { ROSTER, VIEWS } from '../utils/games';
import { VETO_HAND } from '../utils/records';
import { Section } from './Section';

type Pick = ComponentProps<typeof VoteCloseUp>['pick'];

type Kind = Parameters<typeof coverFor>[0];
type Tier = Parameters<typeof coverFor>[1];

/** A tray's height in rem as the game sizes it: a 375 × 667 phone's camera box (539 px) by default. */
const trayRem = (kind: Kind, tier: Tier = 'compact', box = 539) =>
  (coverFor(kind, tier, 'voting', box) * box) / 16;
const VOTE_REM = trayRem('vote');
/** A 1440 × 900 desktop's camera box (745 px). */
const WIDE_VOTE_REM = trayRem('vote', 'wide', 745);

/** The President's three, as the top of the deck: real policies from the engine's draw. */
const PEEK_VIEW = { ...VIEWS.discard, peek: VIEWS.discard.hand };

type TrayProps = { label: string; rem: number; wide?: boolean; children: ReactNode };

/**
 * The tray as the game frames it: `--cover` of a stage `--stage-h` tall, at a phone's width, or
 * `wide` at a desktop's, spilling out of both sides of the gallery's column.
 */
function Tray({ label, rem, wide = false, children }: TrayProps) {
  return (
    <figure className={cn('flex flex-col gap-2 self-center', !wide && 'w-full max-w-[23.5rem]')}>
      <figcaption className="text-xs text-paper-muted">{label}</figcaption>
      <div
        style={{ height: `${rem}rem`, '--cover': 1, '--stage-h': `${rem}rem` } as CSSProperties}
        className={cn(
          'relative shrink-0 overflow-hidden rounded-card bg-ink-950 @container',
          wide && 'w-[min(44rem,calc(100vw-2rem))]',
        )}
      >
        {children}
      </div>
    </figure>
  );
}

/** The vote committed: the raised Ja! flies out of an inert tray. The button plays it again. */
function CastTray() {
  const [cast, setCast] = useState<Vote | null>('ja');
  return (
    <div className="flex flex-col items-center gap-2">
      <Tray label="Committed: the Ja! flies out, the Nein stays down" rem={VOTE_REM}>
        <CloseUp title="Your vote">
          <VoteCloseUp game={VIEWS.vote} pick="ja" cast={cast} onChoose={() => {}} named={false} />
        </CloseUp>
      </Tray>
      <Button variant="secondary" onClick={() => setCast(cast ? null : 'ja')}>
        {cast ? 'Raise it again' : 'Cast Ja!'}
      </Button>
    </div>
  );
}

/**
 * Dev only: every close-up in its tray at phone size, built from real engine views. Claims beside
 * a move only happen from the medium tier, so that one tray is desktop-wide.
 */
export function CloseUpGallery() {
  const [ballot, setBallot] = useState<Pick>(null);
  const [card, setCard] = useState<Pick>(null);
  const [kept, setKept] = useState<Pick>(null);
  const hostId = ROSTER[0]!.id;

  return (
    <Section title="Close-ups">
      <p className="text-sm text-paper-muted">
        Hold the cards to look. Picks are live; commits go nowhere here.
      </p>
      <Tray
        label="Ballots lying on the tray: tap one to raise it, the other to swap"
        rem={VOTE_REM}
      >
        <CloseUp title="Your vote">
          <VoteCloseUp
            game={VIEWS.vote}
            pick={ballot}
            cast={null}
            onChoose={setBallot}
            named={false}
          />
        </CloseUp>
      </Tray>
      <Tray label="Ja! raised, Nein dimmed where it lies" rem={VOTE_REM}>
        <CloseUp title="Your vote">
          <VoteCloseUp game={VIEWS.vote} pick="ja" cast={null} onChoose={() => {}} named={false} />
        </CloseUp>
      </Tray>
      <CastTray />
      <Tray
        label="Ballots with a claim still open, medium and wide screens"
        rem={WIDE_VOTE_REM}
        wide
      >
        <CloseUp title="Your vote">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <VoteCloseUp game={VIEWS.vote} pick={ballot} cast={null} onChoose={setBallot} />
            </div>
            <Claims game={VIEWS.claims} beside />
          </div>
        </CloseUp>
      </Tray>
      <Tray label="Your policies: the President's three" rem={trayRem('discard')}>
        <CloseUp title="Your policies">
          <HandCloseUp
            game={VIEWS.discard}
            hostId={hostId}
            kind="discard"
            pick={card}
            onChoose={setCard}
          />
        </CloseUp>
      </Tray>
      <Tray label="Your policies: the Chancellor's two" rem={trayRem('enact')}>
        <CloseUp title="Your policies">
          <HandCloseUp
            game={VIEWS.enact}
            hostId={hostId}
            kind="enact"
            pick={kept}
            onChoose={setKept}
          />
        </CloseUp>
      </Tray>
      {VETO_HAND && (
        <Tray label="Your policies: veto unlocked" rem={trayRem('enact')}>
          <CloseUp title="Your policies">
            <HandCloseUp
              game={VETO_HAND}
              hostId={hostId}
              kind="enact"
              pick={kept}
              onChoose={setKept}
            />
          </CloseUp>
        </Tray>
      )}
      <Tray label="Policy peek" rem={trayRem('peek')}>
        <CloseUp title="Top of the deck">
          <PeekCloseUp game={PEEK_VIEW} />
        </CloseUp>
      </Tray>
      <Tray label="Veto asked" rem={trayRem('veto')}>
        <CloseUp title="Veto?">
          <VetoCloseUp />
        </CloseUp>
      </Tray>
      <Tray label="Dossier" rem={trayRem('investigation')}>
        <CloseUp title="Sam's party">
          <InvestigationCloseUp name="Sam" party="fascist" onClose={() => {}} />
        </CloseUp>
      </Tray>
      <Tray label="Claim tiles" rem={trayRem('claims')}>
        <CloseUp title="Your claim">
          <Claims game={VIEWS.claims} />
        </CloseUp>
      </Tray>
    </Section>
  );
}
