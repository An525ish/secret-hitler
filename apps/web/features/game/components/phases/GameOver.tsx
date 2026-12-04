'use client';

import { CLIENT_EVENTS, type PlayerView, type RoomView } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { WIN_REASON } from '../../utils/view';

export function GameOver({ room, game }: { room: RoomView; game: PlayerView }) {
  const { send, pending } = useIntent();
  const host = room.seats.find((s) => s.id === room.hostId)?.name ?? 'the host';

  return (
    <div className="flex flex-col gap-4 text-center">
      {game.winReason && <p className="text-paper-muted">{WIN_REASON[game.winReason]}</p>}
      {room.youId === room.hostId ? (
        <Button size="lg" loading={pending} onClick={() => send(CLIENT_EVENTS.gameEnd, {})}>
          Back to lobby
        </Button>
      ) : (
        <p className="text-sm text-paper-muted">Waiting on {host} to head back to the lobby.</p>
      )}
    </div>
  );
}
