'use client';

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import {
  CLOSEUP_COVER,
  Claims,
  CloseUp,
  HandCloseUp,
  InvestigationCloseUp,
  PeekCloseUp,
  VetoCloseUp,
  VoteCloseUp,
} from '@/features/game';
import { cn } from '@/shared/utils/cn';
import { ROSTER, VIEWS } from '../utils/games';
import { Section } from './Section';

type Pick = ComponentProps<typeof VoteCloseUp>['pick'];

/** A 375 × 667 phone's stage (465 px) under the turn's and the claims' covers. */
const PHONE_STAGE_REM = 29;
const TURN_REM = PHONE_STAGE_REM * CLOSEUP_COVER.compact.turn;
const CLAIMS_REM = PHONE_STAGE_REM * CLOSEUP_COVER.compact.claims;
/** A 1440 × 900 desktop's stage (744 px) under the turn's cover. */
const WIDE_TURN_REM = 46.5 * CLOSEUP_COVER.wide.turn;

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
      <Tray label="Ballots" rem={TURN_REM}>
        <CloseUp title="Your vote">
          <VoteCloseUp game={VIEWS.vote} pick={ballot} cast={null} onChoose={setBallot} />
        </CloseUp>
      </Tray>
      <Tray
        label="Ballots with a claim still open, medium and wide screens"
        rem={WIDE_TURN_REM}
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
      <Tray label="Your policies: the President's three" rem={TURN_REM}>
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
      <Tray label="Your policies: the Chancellor's two" rem={TURN_REM}>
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
      <Tray label="Policy peek" rem={TURN_REM}>
        <CloseUp title="Top of the deck">
          <PeekCloseUp game={PEEK_VIEW} />
        </CloseUp>
      </Tray>
      <Tray label="Veto asked" rem={TURN_REM}>
        <CloseUp title="Veto?">
          <VetoCloseUp />
        </CloseUp>
      </Tray>
      <Tray label="Dossier" rem={TURN_REM}>
        <CloseUp title="Sam's party">
          <InvestigationCloseUp name="Sam" party="fascist" onClose={() => {}} />
        </CloseUp>
      </Tray>
      <Tray label="Claim tiles" rem={CLAIMS_REM}>
        <CloseUp title="Your claim">
          <Claims game={VIEWS.claims} />
        </CloseUp>
      </Tray>
    </Section>
  );
}
