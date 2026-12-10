'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import type { RoomClosedReason } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import type { RequestErrorCode } from '@/shared/lib/socket';
import { errorMessage } from '@/shared/utils/errorMessage';
import { SESSION_CLOSE } from '@/shared/utils/viewTransitions';
import { useIdentity, useIdentityHydrated } from '@/features/identity';
import { useRoomConnection } from '../hooks/useRoomConnection';
import { useRoomStore } from '../stores/roomStore';
import { isTransientJoinError } from '../utils/joinErrors';
import { normalizeRoomCode } from '../utils/roomCode';
import { JoinRoomForm } from './JoinRoomForm';
import { Lobby } from './lobby/Lobby';
import { RoomMessage } from './RoomMessage';

const loadGame = () => import('@/features/game');
/** Not in the room page's first load: the lobby fetches it in the background (`ConnectedRoom`). */
const Game = dynamic(() => loadGame().then((m) => m.Game));

/**
 * The room route's client entry. It reads the code from the URL itself, so a navigation from the
 * landing renders the lobby in its first commit and the chamber can glide across.
 */
export function Room() {
  const code = normalizeRoomCode(useParams<{ code?: string }>().code);
  const hydrated = useIdentityHydrated();
  const confirmed = useIdentity((s) => code !== null && s.confirmedFor === code);
  const [attempt, setAttempt] = useState(0);

  // Leaving for "/" renders once more with no code; the exit transition has its snapshot by then.
  if (code === null) return null;

  if (!hydrated) return <RoomMessage title={`Room ${code}`} body="Connecting…" busy />;

  // A returning player (seat token) or one who just typed their name goes straight in.
  const ready = confirmed || code in useIdentity.getState().seats;
  if (!ready) return <JoinRoomForm code={code} />;

  return (
    <ConnectedRoom
      key={attempt}
      code={code}
      onRetry={() => setAttempt((n) => n + 1)}
      onRename={() => useIdentity.getState().confirmFor(null)}
    />
  );
}

type ConnectedProps = { code: string; onRetry: () => void; onRename: () => void };

function ConnectedRoom({ code, onRetry, onRename }: ConnectedProps) {
  const { status, joinError, reassigned } = useRoomConnection(code);
  // The store still holds the last room until this one's connection resets it.
  const view = useRoomStore((s) => (s.view?.code === code ? s.view : null));
  const closed = useRoomStore((s) => s.closed);

  // Ready before the host taps Start, so the game never opens on a blank screen.
  useEffect(() => void loadGame(), []);

  if (closed) return <Closed code={code} reason={closed} onRetry={onRetry} />;
  if (joinError) return <JoinFailed code={code} error={joinError} {...{ onRetry, onRename }} />;

  // While connecting the lobby is already up, so it stays mounted when the view arrives.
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
      {status === 'unreachable' && (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-3 bg-fascist-deep px-3 text-sm font-medium text-paper"
        >
          <p>Can&apos;t reach the server. Check your connection.</p>
          <button type="button" onClick={onRetry} className="min-h-11 font-bold underline">
            Try again
          </button>
        </div>
      )}
      {view?.game ? (
        <Game room={view} game={view.game} />
      ) : (
        <Lobby code={code} room={view} reassigned={reassigned} />
      )}
    </>
  );
}

function useGoHome(code: string) {
  const router = useRouter();
  // Replace, so Back from home never lands in a room you left and quietly rejoins it.
  return () => {
    useIdentity.getState().forgetSeat(code);
    router.replace('/', { transitionTypes: SESSION_CLOSE });
  };
}

const CLOSED_COPY: Record<RoomClosedReason, { title: string; body: string; retry?: string }> = {
  kicked: { title: 'Removed', body: 'The host removed you from the room.' },
  openedElsewhere: {
    title: 'Open in another tab',
    body: 'You opened this room somewhere else. Only one tab can hold your seat.',
    retry: 'Play in this tab',
  },
  serverRestart: {
    title: 'Server restarted',
    body: 'The server restarted, so this room is gone. Start a new one from home.',
  },
};

function Closed({
  code,
  reason,
  onRetry,
}: { code: string; reason: RoomClosedReason } & {
  onRetry: () => void;
}) {
  const goHome = useGoHome(code);
  const copy = CLOSED_COPY[reason];
  return (
    <RoomMessage title={copy.title} body={copy.body}>
      {copy.retry && <Button onClick={onRetry}>{copy.retry}</Button>}
      <Button variant={copy.retry ? 'ghost' : 'primary'} onClick={goHome}>
        Back home
      </Button>
    </RoomMessage>
  );
}

function JoinFailed({
  code,
  error,
  onRetry,
  onRename,
}: { code: string; error: RequestErrorCode } & Omit<ConnectedProps, 'code'>) {
  const goHome = useGoHome(code);
  const retryable = isTransientJoinError(error);
  return (
    <RoomMessage title={`Can't join ${code}`} body={errorMessage(error)}>
      {error === 'nameTaken' && <Button onClick={onRename}>Change name</Button>}
      {retryable && <Button onClick={onRetry}>Try again</Button>}
      <Button variant={error === 'nameTaken' || retryable ? 'ghost' : 'primary'} onClick={goHome}>
        Back home
      </Button>
    </RoomMessage>
  );
}
