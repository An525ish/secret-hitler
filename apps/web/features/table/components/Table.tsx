'use client';

import { errorMessage } from '@/shared/utils/errorMessage';
import { RoomMessage } from '@/features/room';
import { useTableConnection } from '../hooks/useTableConnection';
import { TableBoard } from './TableBoard';
import { TableLobby } from './TableLobby';

/** Big-screen public board. Never mounts anything private: no PeekGuard, no hand, no role. */
export function Table({ code }: { code: string }) {
  const { view, status, error } = useTableConnection(code);

  if (status === 'closed') {
    return <RoomMessage title="Room closed" body="Everyone left, so the room shut down." />;
  }
  if (error) return <RoomMessage title={`Can't show ${code}`} body={errorMessage(error)} />;
  if (!view) return <RoomMessage title={`Table ${code}`} body="Connecting…" busy />;

  return (
    <>
      {status === 'reconnecting' && (
        <p
          role="status"
          className="fixed inset-x-0 top-0 z-40 bg-fascist-deep py-1 text-center text-sm font-medium text-paper"
        >
          Connection lost. Reconnecting…
        </p>
      )}
      {view.game ? <TableBoard table={view} game={view.game} /> : <TableLobby table={view} />}
    </>
  );
}
