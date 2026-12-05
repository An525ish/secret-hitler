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
 * The dossier on the player you investigated: their party card lies face down in a folder.
 * Hold it to look. It stays over any later close-up until you close it.
 */
export function InvestigationCloseUp({ name, party, onClose }: Props) {
  return (
    <div className="flex items-center gap-4">
      {/* A 5:7 card as tall as the tray leaves under its title, padding and the folder's edges. */}
      <div className="relative shrink-0 rounded-card rounded-tl-none surface-paper px-2 pt-5 pb-2 [--card-w:clamp(2.5rem,(var(--cover)*var(--stage-h)_-_5.25rem)*5/7,6rem)]">
        <span aria-hidden className="absolute -top-3 left-0 h-3 w-12 rounded-t-card bg-paper" />
        <span aria-hidden className="stamp absolute top-0.5 right-1 text-badge text-fascist">
          Confidential
        </span>
        {party && (
          <TiltCard
            label={`${name}'s party card`}
            face={<PartyCard party={party} size="fluid" />}
            faceLabel={`${name} is a ${ROLE_META[party].label}.`}
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="text-sm text-paper-muted">
          Only you see this. Tell the table whatever you like.
        </p>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
