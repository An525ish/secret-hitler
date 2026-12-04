'use client';

import { useEffect, type ReactNode } from 'react';
import type { PlayerId, PlayerView, RoomView } from '@secret-hitler/core';
import { Sheet } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { claimActions } from '../utils/claims';
import { cue } from '../utils/cue';
import { turnActions } from '../utils/view';
import { Claims } from './Claims';
import { GameOver } from './phases/GameOver';
import { Legislate } from './phases/Legislate';
import { Peek } from './phases/Peek';
import { PickTarget } from './phases/PickTarget';
import { Vote } from './phases/Vote';
import { VetoDecision } from './phases/VetoDecision';

type Props = {
  room: RoomView;
  game: PlayerView;
  title: string;
  selected: PlayerId | null;
};

function PhaseBody({ game, selected }: { game: PlayerView; selected: PlayerId | null }): ReactNode {
  switch (game.phase) {
    case 'nominating':
      return <PickTarget game={game} selected={selected} />;
    case 'voting':
      return <Vote />;
    case 'legislativePresident':
      return <Legislate game={game} office="president" />;
    case 'legislativeChancellor':
      return <Legislate game={game} office="chancellor" />;
    case 'vetoPending':
      return <VetoDecision />;
    case 'executive':
      return game.power === 'peek' ? (
        <Peek game={game} />
      ) : (
        <PickTarget game={game} selected={selected} />
      );
    case 'gameOver':
      return null;
  }
}

function PhasePanel({
  room,
  game,
  selected,
}: {
  room: RoomView;
  game: PlayerView;
  selected: PlayerId | null;
}) {
  if (game.phase === 'gameOver') return <GameOver room={room} game={game} />;

  const me = game.players.find((p) => p.id === room.youId);
  const hasTurn = turnActions(game).length > 0;
  const hasClaims = claimActions(game).length > 0;

  if (!hasTurn && !hasClaims) {
    return me && !me.alive ? (
      <p className="text-center text-paper-muted">You are dead. Stay quiet about your role.</p>
    ) : null;
  }

  return (
    <div className="flex flex-col gap-4">
      {hasTurn && <PhaseBody game={game} selected={selected} />}
      {hasClaims && <Claims game={game} />}
    </div>
  );
}

/** Keyed by turn in `Game`, so this mounts once per phase: one cue when your turn starts. */
export function ActionSheet({ title, ...props }: Props) {
  const yourTurn = turnActions(props.game).length > 0;
  const yourMove = yourTurn || claimActions(props.game).length > 0;

  useEffect(() => {
    if (yourTurn) cue('turn');
  }, [yourTurn]);

  return (
    <Sheet title={title} className={cn('min-h-44 transition-colors', yourMove && 'border-t-2 border-brass')}>
      <PhasePanel {...props} />
    </Sheet>
  );
}
