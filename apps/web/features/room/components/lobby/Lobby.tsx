'use client';

import { useState, ViewTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_EVENTS, MIN_PLAYERS, type LobbySeat, type RoomView } from '@secret-hitler/core';
import { Chamber, SuspectMark } from '@/shared/components/art';
import { Button, Dialog } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import {
  CHAMBER_TRANSITION,
  HEADER_TRANSITION,
  SESSION_CLOSE,
  sessionPart,
} from '@/shared/utils/viewTransitions';
import { SoundToggle, useIdentity } from '@/features/identity';
import { lobbyBenches } from '../../utils/lobbyBenches';
import { InviteActions } from './InviteActions';
import { RollCall } from './RollCall';
import { RoomCodeBoard } from './RoomCodeBoard';
import { StartBar } from './StartBar';

type Props = {
  code: string;
  /** `null` while the socket connects: the room shows what this phone already knows. */
  room: RoomView | null;
};

/**
 * The chamber fills as players join. Phones: code, chamber, then invite, players and Start in
 * a sticky bar. Desktop: the landing's split, code and chamber left, the gold panel right.
 */
export function Lobby({ code, room }: Props) {
  const router = useRouter();
  const [kicking, setKicking] = useState<LobbySeat | null>(null);
  const { send, pending } = useIntent();
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const you = room ? room.seats.find((s) => s.id === room.youId) : { name: name.trim(), avatar };

  const kick = (seat: LobbySeat) => {
    setKicking(null);
    send(CLIENT_EVENTS.lobbyKick, { playerId: seat.id });
  };

  const leave = () =>
    send(CLIENT_EVENTS.roomLeave, {}, () => {
      useIdentity.getState().forgetSeat(code);
      router.push('/', { transitionTypes: SESSION_CLOSE });
    });

  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <ViewTransition {...HEADER_TRANSITION}>
        <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:col-span-2 lg:px-10 lg:pt-6">
          <SuspectMark className="size-10" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={leave}
              disabled={pending}
              className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline disabled:opacity-60"
            >
              Leave room
            </button>
            <SoundToggle music />
          </div>
        </header>
      </ViewTransition>

      <main
        id="main"
        className="flex flex-1 flex-col lg:col-span-2 lg:grid lg:min-h-0 lg:grid-cols-subgrid"
      >
        <div className="flex flex-col lg:min-h-0 lg:pb-6">
          <div style={sessionPart('lobby-board', 'above')}>
            <RoomCodeBoard code={code} className="px-5" />
          </div>
          <ViewTransition {...CHAMBER_TRANSITION}>
            <Chamber
              benches={lobbyBenches(room)}
              seat={{ avatar: you?.avatar ?? null, name: you?.name ?? '' }}
              lit={!!room && room.seats.length >= MIN_PLAYERS}
              className="-mt-2 h-[38dvh] max-h-[26rem] min-h-56 w-full sm:h-[44dvh] sm:max-h-[32rem] lg:mt-0 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1"
            />
          </ViewTransition>
        </div>

        <div
          style={sessionPart('lobby-panel', 'right')}
          className="px-5 pt-4 lg:flex lg:min-h-0 lg:items-center lg:justify-center lg:px-10 lg:py-6"
        >
          <div
            aria-busy={!room || undefined}
            className="flex flex-col gap-7 sm:mx-auto sm:max-w-lg sm:p-8 sm:deco-frame lg:max-h-full lg:w-full lg:max-w-md lg:overflow-y-auto 2xl:max-w-lg 2xl:p-10"
          >
            <InviteActions code={code} />
            {room ? (
              <>
                <RollCall room={room} onKick={setKicking} />
                <StartBar
                  room={room}
                  onStart={() => send(CLIENT_EVENTS.gameStart, {})}
                  starting={pending}
                />
              </>
            ) : (
              <p role="status" className="text-center text-sm text-paper-muted">
                Taking your seat…
              </p>
            )}
          </div>
        </div>
      </main>

      <Dialog
        open={kicking !== null}
        onClose={() => setKicking(null)}
        title={`Kick ${kicking?.name ?? ''}?`}
        description="They can join again with the code."
      >
        <div className="flex flex-col gap-3">
          <Button variant="danger" onClick={() => kicking && kick(kicking)}>
            Kick
          </Button>
          <Button variant="ghost" onClick={() => setKicking(null)}>
            Cancel
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
