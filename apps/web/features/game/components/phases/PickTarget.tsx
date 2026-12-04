'use client';

import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { Button, HoldButton } from '@/shared/components/ui';
import { useGameActions } from '../../hooks/useGameActions';
import { nameOf } from '../../utils/view';

type Props = { game: PlayerView; selected: PlayerId | null };

const CONFIRM = {
  nominate: (n: string) => `Nominate ${n}`,
  investigate: (n: string) => `Investigate ${n}`,
  specialElection: (n: string) => `Make ${n} President`,
  execution: (n: string) => `Execute ${n}`,
  peek: (n: string) => n,
};

/** Nomination and every targeted power: pick on the grid, confirm here. */
export function PickTarget({ game, selected }: Props) {
  const { act, pending } = useGameActions();
  const kind = game.phase === 'nominating' ? 'nominate' : (game.power ?? 'nominate');

  if (!selected) {
    return <p className="text-center text-paper-muted">Tap a player above.</p>;
  }

  const label = CONFIRM[kind](nameOf(game, selected));
  const confirm = () =>
    act(
      kind === 'nominate'
        ? { type: 'nominate', chancellorId: selected }
        : { type: 'usePower', targetId: selected },
    );

  return kind === 'execution' ? (
    <HoldButton onConfirm={confirm} durationMs={1500} disabled={pending} className="w-full">
      {label}
    </HoldButton>
  ) : (
    <Button size="lg" onClick={confirm} loading={pending} className="w-full">
      {label}
    </Button>
  );
}
