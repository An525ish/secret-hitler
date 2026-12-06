'use client';

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import {
  CLOSEUP_COVER,
  Claims,
  CloseUp,
  HandCloseUp,
  InvestigationCloseUp,
  VoteCloseUp,
} from '@/features/game';
import { PeekGuard, RoleCard } from '@/shared/components/ui';
import { ROSTER, VIEWS } from '../utils/games';
import { Section } from './Section';

type Pick = ComponentProps<typeof VoteCloseUp>['pick'];

/** A 375 × 667 phone's stage (465 px) under the turn's and the claims' covers. */
const PHONE_STAGE_REM = 29;
const TURN_REM = PHONE_STAGE_REM * CLOSEUP_COVER.compact.turn;
const CLAIMS_REM = PHONE_STAGE_REM * CLOSEUP_COVER.compact.claims;

/** The tray as the game frames it: `--cover` of a stage `--stage-h` tall. */
function Tray({ label, rem, children }: { label: string; rem: number; children: ReactNode }) {
  return (
    <figure className="flex w-full max-w-[23.5rem] flex-col gap-2 self-center">
      <figcaption className="text-xs text-paper-muted">{label}</figcaption>
      <div
        style={{ height: `${rem}rem`, '--cover': 1, '--stage-h': `${rem}rem` } as CSSProperties}
        className="relative overflow-hidden rounded-card bg-ink-950 @container"
      >
        {children}
      </div>
    </figure>
  );
}

/** Dev only: every close-up in its tray at phone size, built from real engine views. */
export function CloseUpGallery() {
  const [ballot, setBallot] = useState<Pick>(null);
  const [card, setCard] = useState<Pick>(null);
  const [kept, setKept] = useState<Pick>(null);
  const hostId = ROSTER[0]!.id;

  return (
    <Section title="Close-ups">
      <p className="text-sm text-paper-muted">
        Hold the envelope and the cards to look. Picks are live; commits go nowhere here.
      </p>
      <figure className="flex flex-col gap-2 self-center">
        <figcaption className="text-xs text-paper-muted">Envelope: closed, hold to open</figcaption>
        <PeekGuard subject="your role" className="h-72 w-48">
          <div className="flex justify-center pt-2">
            <RoleCard role="hitler" />
          </div>
        </PeekGuard>
      </figure>
      <Tray label="Ballots" rem={TURN_REM}>
        <CloseUp title="Your vote">
          <VoteCloseUp
            game={VIEWS.vote}
            roster={ROSTER}
            pick={ballot}
            cast={null}
            onChoose={setBallot}
          />
        </CloseUp>
      </Tray>
      <Tray label="Dispatch box: the President's three" rem={TURN_REM}>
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
      <Tray label="Dispatch box: the Chancellor's two" rem={TURN_REM}>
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
      <Tray label="Dossier" rem={TURN_REM}>
        <CloseUp title="Sam's party">
          <InvestigationCloseUp name="Sam" party="fascist" onClose={() => {}} />
        </CloseUp>
      </Tray>
      <Tray label="Claim chips" rem={CLAIMS_REM}>
        <CloseUp title="Your claim">
          <Claims game={VIEWS.claims} />
        </CloseUp>
      </Tray>
    </Section>
  );
}
