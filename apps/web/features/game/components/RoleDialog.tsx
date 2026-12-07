'use client';

import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { Button, Dialog, RoleCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { RoleEnvelope } from './role/RoleEnvelope';
import { RoleKnowledge } from './role/RoleKnowledge';

type Props = {
  game: PlayerView;
  youId: PlayerId;
  /** The room's seats, for your teammates' portraits. Without it they show by name only. */
  roster?: readonly LobbySeat[];
  open: boolean;
  onClose: () => void;
};

const HINT = 'Hold the seal to look. Tilt the screen away.';

/** A bottom sheet on phones, a centred sheet from 40rem: the record's lacquer, one column. */
const SHEET = cn(
  'record-sheet @container overflow-hidden open:flex open:flex-col backdrop:[backdrop-filter:none]',
  'w-full max-w-full max-h-[calc(100dvh-0.5rem)] max-sm:mb-0',
  'sm:w-[min(100%-2rem,28rem)]',
);

/**
 * Everything secret this player knows, in a sealed dossier envelope on a lacquer sheet: hold
 * the seal and the role card slides out, with your team or what you know beneath it. Escape,
 * the backdrop and Close end it, and the native dialog hands focus back to your desk envelope.
 */
export function RoleDialog({ game, youId, roster = [], open, onClose }: Props) {
  const role = game.players.find((p) => p.id === youId)?.role;

  return (
    <Dialog
      bare
      open={open}
      onClose={onClose}
      title="Your role"
      description={HINT}
      className={SHEET}
    >
      <p aria-hidden className="shrink-0 tray-title">
        <span>Your role</span>
      </p>
      <div className="flex min-h-0 flex-col items-center gap-3 px-4 pt-3 pb-safe">
        <RoleEnvelope card={role && <RoleCard role={role} size="fluid" />} hint={HINT}>
          <RoleKnowledge game={game} youId={youId} roster={roster} />
        </RoleEnvelope>
        <Button variant="ghost" onClick={onClose} className="min-w-32">
          Close
        </Button>
      </div>
    </Dialog>
  );
}
