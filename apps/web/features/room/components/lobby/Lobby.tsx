'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_EVENTS, type LobbySeat, type RoomView } from '@secret-hitler/core';
import { Chamber, SuspectMark } from '@/shared/components/art';
import { Button, Dialog } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { useIdentity } from '@/features/identity';
import { lobbyBenches } from '../../utils/lobbyBenches';
import { InviteActions } from './InviteActions';
import { RollCall } from './RollCall';
import { RoomCodeBoard } from './RoomCodeBoard';
import { StartBar } from './StartBar';

/**
 * The chamber fills as players join. Phones: code, chamber, then invite, players and Start in
 * a sticky bar. Desktop: the landing's split, code and chamber left, the gold panel right.
 */
export function Lobby({ room }: { room: RoomView }) {
  const router = useRouter();
  const [kicking, setKicking] = useState<LobbySeat | null>(null);
  const { send, pending } = useIntent();
  const you = room.seats.find((s) => s.id === room.youId);

  const kick = (seat: LobbySeat) => {
    setKicking(null);
    send(CLIENT_EVENTS.lobbyKick, { playerId: seat.id });
  };

  const leave = () =>
    send(CLIENT_EVENTS.roomLeave, {}, () => {
      useIdentity.getState().forgetSeat(room.code);
      router.push('/');
    });

  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:col-span-2 lg:px-10 lg:pt-6">
        <SuspectMark className="size-10" />
        <button
          type="button"
          onClick={leave}
          disabled={pending}
          className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline disabled:opacity-60"
        >
          Leave room
        </button>
      </header>

      <main
        id="main"
        className="flex flex-1 flex-col lg:col-span-2 lg:grid lg:min-h-0 lg:grid-cols-subgrid"
      >
        <div className="flex flex-col lg:min-h-0 lg:pb-6">
          <RoomCodeBoard code={room.code} className="px-5" />
          <Chamber
            benches={lobbyBenches(room)}
            seat={{ avatar: you?.avatar ?? null, name: you?.name ?? '' }}
            className="-mt-2 h-[38dvh] max-h-[26rem] min-h-56 w-full sm:h-[44dvh] sm:max-h-[32rem] lg:mt-0 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1"
          />
        </div>

        <div className="px-5 pt-4 lg:flex lg:min-h-0 lg:items-center lg:justify-center lg:px-10 lg:py-6">
          <div className="flex flex-col gap-7 sm:mx-auto sm:max-w-lg sm:p-8 sm:deco-frame lg:max-h-full lg:w-full lg:max-w-md lg:overflow-y-auto 2xl:max-w-lg 2xl:p-10">
            <InviteActions code={room.code} />
            <RollCall room={room} onKick={setKicking} />
            <StartBar
              room={room}
              onStart={() => send(CLIENT_EVENTS.gameStart, {})}
              starting={pending}
            />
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
