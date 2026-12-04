'use client';

import type { PlayerId, PlayerView, RoomView } from '@secret-hitler/core';
import { Sheet } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { turnActions } from '../utils/view';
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

function Panel({ room, game, selected }: Omit<Props, 'title'>) {
  if (game.phase === 'gameOver') return <GameOver room={room} game={game} />;

  const me = game.players.find((p) => p.id === room.youId);
  if (turnActions(game).length === 0) {
    return me && !me.alive ? (
      <p className="text-center text-paper-muted">You are dead. Stay quiet about your role.</p>
    ) : null;
  }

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
  }
}

export function ActionSheet({ title, ...props }: Props) {
  const yourMove = turnActions(props.game).length > 0;
  return (
    <Sheet title={title} className={cn('transition-colors', yourMove && 'border-t-2 border-brass')}>
      <Panel {...props} />
    </Sheet>
  );
}
