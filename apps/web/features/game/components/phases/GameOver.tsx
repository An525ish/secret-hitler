'use client';

import { lazy, Suspense } from 'react';
import { CLIENT_EVENTS, type PlayerView, type RoomView } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';

const ReplayTimeline = lazy(() =>
  import('../log/ReplayTimeline').then((m) => ({ default: m.ReplayTimeline })),
);

export function GameOver({ room, game }: { room: RoomView; game: PlayerView }) {
  const { send, pending } = useIntent();
  const host = room.seats.find((s) => s.id === room.hostId)?.name ?? 'the host';

  return (
    <div className="flex flex-col gap-4">
      <Suspense
        fallback={<p className="text-center text-sm text-paper-muted">Getting the replay.</p>}
      >
        <ReplayTimeline game={game} />
      </Suspense>
      {room.youId === room.hostId ? (
        <Button size="lg" loading={pending} onClick={() => send(CLIENT_EVENTS.gameEnd, {})}>
          Back to lobby
        </Button>
      ) : (
        <p className="text-center text-sm text-paper-muted">
          Waiting on {host} to head back to the lobby.
        </p>
      )}
    </div>
  );
}
