'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { RoomClosedReason, RoomView } from '@secret-hitler/core';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS, Button } from '@/shared/components/ui';
import type { RequestErrorCode } from '@/shared/lib/socket';
import { cn } from '@/shared/utils/cn';
import { errorMessage } from '@/shared/utils/errorMessage';
import { SESSION_CLOSE } from '@/shared/utils/viewTransitions';
import { useIdentity } from '@/features/identity';
import { isTransientJoinError } from '../utils/joinErrors';
import { noticeChamber } from '../utils/noticeChamber';
import { RoomNotice } from './RoomNotice';

function useGoHome(code: string) {
  const router = useRouter();
  // Replace, so Back from home never lands in a room you left and quietly rejoins it.
  return () => {
    useIdentity.getState().forgetSeat(code);
    router.replace('/', { transitionTypes: SESSION_CLOSE });
  };
}

/** The persisted you: only read here, past the room's hydration gate. */
function useYou() {
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  return { name: name.trim(), avatar };
}

const CLOSED_COPY: Record<
  RoomClosedReason,
  { title: string; body: (host: string) => string; retry?: string }
> = {
  kicked: {
    title: 'Removed',
    body: (host) => `${host} removed you. You can join again with the code.`,
  },
  openedElsewhere: {
    title: 'In another tab',
    body: () => 'You opened this room somewhere else. Only one tab can hold your seat.',
    retry: 'Play in this tab',
  },
  serverRestart: {
    title: 'Server restarted',
    body: () => 'The server restarted, so this room is gone. Start a new one from home.',
  },
  closedByAdmin: {
    title: 'Room closed',
    body: () => 'This room was closed. Start a new one from home.',
  },
};

/** `room` is the last view before it closed, so the benches and the host's name stay. */
export function RoomClosed({
  code,
  reason,
  room,
  onRetry,
}: {
  code: string;
  reason: RoomClosedReason;
  room: RoomView | null;
  onRetry: () => void;
}) {
  const goHome = useGoHome(code);
  const you = useYou();
  const copy = CLOSED_COPY[reason];
  const host = room?.seats.find((seat) => seat.id === room.hostId)?.name ?? 'The host';
  return (
    <RoomNotice
      code={code}
      chamber={noticeChamber({ kind: 'closed', reason }, you, room)}
      title={copy.title}
      body={copy.body(host)}
    >
      {copy.retry && (
        <Button size="lg" onClick={onRetry}>
          {copy.retry}
        </Button>
      )}
      <Button
        variant={copy.retry ? 'ghost' : 'primary'}
        size={copy.retry ? 'md' : 'lg'}
        onClick={goHome}
      >
        Back home
      </Button>
    </RoomNotice>
  );
}

/** The card's plate for a refused join; the line under it is `errorMessage`. */
const REFUSED_TITLE: Partial<Record<RequestErrorCode, string>> = {
  roomNotFound: 'No such room',
  roomFull: 'Room full',
  gameInProgress: 'Game running',
  nameTaken: 'Name taken',
  avatarTaken: 'Character taken',
};

const refusedTitle = (error: RequestErrorCode) => REFUSED_TITLE[error] ?? 'Can’t join';

export function JoinRefused({
  code,
  error,
  onRetry,
  onRename,
}: {
  code: string;
  error: RequestErrorCode;
  onRetry: () => void;
  onRename: () => void;
}) {
  const goHome = useGoHome(code);
  const you = useYou();
  const fix = error === 'nameTaken' || isTransientJoinError(error);
  return (
    <RoomNotice
      code={code}
      chamber={noticeChamber({ kind: 'refused', error }, you)}
      title={refusedTitle(error)}
      body={errorMessage(error)}
    >
      {error === 'nameTaken' && (
        <Button size="lg" onClick={onRename}>
          Change name
        </Button>
      )}
      {isTransientJoinError(error) && (
        <Button size="lg" onClick={onRetry}>
          Try again
        </Button>
      )}
      <Button variant={fix ? 'ghost' : 'primary'} size={fix ? 'md' : 'lg'} onClick={goHome}>
        Back home
      </Button>
    </RoomNotice>
  );
}

/** A shared link to a room that's gone, found by the join screen's peek before you sit. */
export function MissingRoom({ code }: { code: string }) {
  return (
    <RoomNotice
      code={code}
      chamber={noticeChamber({ kind: 'refused', error: 'roomNotFound' }, null)}
      title={refusedTitle('roomNotFound')}
      body={errorMessage('roomNotFound')}
    >
      <Link href="/" className={cn(BUTTON_BASE, BUTTON_VARIANTS.primary, BUTTON_SIZES.lg)}>
        Back home
      </Link>
    </RoomNotice>
  );
}
