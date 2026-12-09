'use client';

import type { Party } from '@secret-hitler/core';
import { Button, PartyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { TiltCard } from './TiltCard';

type Props = {
  /** Who you investigated. */
  name: string;
  /** Their party, from your own view. Null if the view does not carry it. */
  party: Party | null;
  onClose: () => void;
};

/**
 * The dossier on the player you investigated: a kraft folder under a brass clip, their party
 * card lying face down inside. Hold it to look. It stays over any later close-up until you
 * close it.
 */
export function InvestigationCloseUp({ name, party, onClose }: Props) {
  return (
    <div className="flex items-center justify-center gap-4">
      {/*
        A 5:7 card as tall as the tray's room leaves under the folder's edges and its tab, which
        the folder's top margin keeps clear of the title plate. Held, it tilts up into 84% of its
        height (`--span`), so the folder tucks the rest; flat under reduced motion, it needs it all.
      */}
      <div className="relative mt-3 flex min-w-28 shrink-0 justify-center rounded-card rounded-tl-none px-2.5 pt-5 pb-7 dossier-folder [--span:0.84] motion-reduce:[--span:1] [--card-w:clamp(2.5rem,(var(--room)_-_3.75rem)/var(--span)*5/7,6rem)]">
        <span aria-hidden className="absolute -top-3 left-0 h-3 w-12 rounded-t-card bg-kraft" />
        <span
          aria-hidden
          className="absolute -top-2 right-3 h-6 w-3 rounded-xs border border-ink-950/30 foil-surface"
        />
        <span aria-hidden className="absolute inset-x-0 bottom-1.5 flex justify-center">
          <span className="stamp px-1 text-[0.5625rem] text-fascist-deep">Confidential</span>
        </span>
        {party && (
          <div className="mt-[calc(var(--card-w)*1.4*(var(--span)_-_1))]">
            <TiltCard
              label={`${name}'s party card`}
              face={<PartyCard party={party} size="fluid" />}
              faceLabel={`${name} is a ${ROLE_META[party].label}.`}
            />
          </div>
        )}
      </div>
      <div className="flex max-w-[16rem] min-w-0 flex-1 flex-col gap-3">
        <p className="text-sm/5 text-paper-muted">
          Only you see this. Tell the table whatever you like.
        </p>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
