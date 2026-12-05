'use client';

import { CLIENT_EVENTS, type PlayerId, type PlayerView } from '@secret-hitler/core';
import { Button, HoldButton } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { useGameActions } from '../../hooks/useGameActions';
import { HOLD_MS, primaryFor, type TurnPick } from '../../utils/primary';

type Props = {
  game: PlayerView;
  hostId: PlayerId;
  /** This turn's pick (seat, ballot or card position). */
  pick: TurnPick;
  /** Runs once the server accepts the move. On a rejection the pick stays, so the player retries. */
  onAccepted?: () => void;
};

/**
 * The bottom bar's one commit: a hold for irreversible picks, a tap for the rest, and a hint
 * naming what to pick while nothing legal is picked. Renders nothing when there is no commit.
 */
export function PrimaryAction({ game, hostId, pick, onAccepted }: Props) {
  const { act, pending: acting } = useGameActions();
  const { send, pending: ending } = useIntent();
  const primary = primaryFor({ game, hostId, pick });
  if (!primary) return null;

  if (primary.disabled) {
    return (
      <p className="flex min-h-14 w-full items-center justify-center rounded-pill border-2 border-dashed border-ink-600 px-6 text-center font-display text-lg font-bold tracking-wide text-paper-muted uppercase">
        {primary.label}
      </p>
    );
  }

  const { intent, label, hold, variant } = primary;
  const pending = acting || ending;
  const commit = () =>
    intent.kind === 'end'
      ? send(CLIENT_EVENTS.gameEnd, {}, onAccepted)
      : act(intent.payload, onAccepted);

  if (hold === 'tap') {
    return (
      <Button size="lg" variant={variant} loading={pending} onClick={commit} className="w-full">
        {label}
      </Button>
    );
  }

  // Keyed by the label, so a hold started on one pick never commits another.
  return (
    <HoldButton
      key={label}
      variant={variant}
      durationMs={HOLD_MS[hold]}
      disabled={pending}
      onConfirm={commit}
      className="w-full"
    >
      {label}
    </HoldButton>
  );
}
