'use client';

import { CLIENT_EVENTS, type PlayerId, type PlayerView } from '@secret-hitler/core';
import { Button, HoldButton, HoldHint } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { useGameActions } from '../../hooks/useGameActions';
import type { Tier } from '../../utils/camera';
import { HOLD_MS, primaryFor, type TurnPick } from '../../utils/primary';

type Props = {
  tier: Tier;
  game: PlayerView;
  hostId: PlayerId;
  /** This turn's pick (seat, ballot or card position). */
  pick: TurnPick;
  /** Runs once the server accepts the move. On a rejection the pick stays, so the player retries. */
  onAccepted?: () => void;
};

/**
 * The caption's one commit: a hold for irreversible picks, a tap for the rest. While nothing
 * legal is picked, a hint names what to pick, except on phones, where the tray or the banner
 * already says it. Renders nothing when there is nothing to show.
 */
export function PrimaryAction({ tier, game, hostId, pick, onAccepted }: Props) {
  const { act, pending: acting } = useGameActions();
  const { send, pending: ending } = useIntent();
  const primary = primaryFor({ game, hostId, pick });
  if (!primary) return null;

  if (primary.disabled) {
    return tier === 'compact' ? null : <HoldHint className="w-full">{primary.label}</HoldHint>;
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
