'use client';

import { useState, ViewTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  CLIENT_EVENTS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type LobbySeat,
  type RoomView,
} from '@secret-hitler/core';
import { Chamber, SuspectMark } from '@/shared/components/art';
import { Button, Dialog } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { sendIfConnected } from '@/shared/lib/socket';
import {
  CHAMBER_TRANSITION,
  HEADER_TRANSITION,
  SESSION_CLOSE,
  sessionPart,
} from '@/shared/utils/viewTransitions';
import { SoundToggle, useIdentity } from '@/features/identity';
import { reassignedNotice, type Reassigned } from '../../utils/characters';
import { benchSeats, lobbyBenches } from '../../utils/lobbyBenches';
import { BenchTag } from './BenchTag';
import { CharacterDialog } from './CharacterDialog';
import { InviteActions } from './InviteActions';
import { RollCall } from './RollCall';
import { RoomCodeBoard } from './RoomCodeBoard';
import { StartBar } from './StartBar';

type Props = {
  code: string;
  /** `null` while the socket connects: the room shows what this phone already knows. */
  room: RoomView | null;
  /** Set when the server gave you another character on join, because someone had yours. */
  reassigned: Reassigned | null;
};

/**
 * The chamber fills as players join. Phones: code, chamber, then invite, players and Start in
 * a sticky bar. Desktop: one stage. The chamber fills it and its benches are the roll call; the
 * code hangs top-left, the invite top-right, and Start sits in a bottom bar (`h-28`, which the
 * chamber's `mb-28` leaves clear) over the stage's foot.
 */
export function Lobby({ code, room, reassigned }: Props) {
  const router = useRouter();
  const [kicking, setKicking] = useState<LobbySeat | null>(null);
  const [picking, setPicking] = useState(false);
  const { send, pending } = useIntent();
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const yourSeat = room?.seats.find((s) => s.id === room.youId);
  const you = room ? yourSeat : { name: name.trim(), avatar };

  const kick = (seat: LobbySeat) => {
    setKicking(null);
    send(CLIENT_EVENTS.lobbyKick, { playerId: seat.id });
  };

  // Home at once, even offline: if the leave never arrives, the server's grace frees the seat.
  // Replace, so Back from home never lands in this room again.
  const leave = () => {
    sendIfConnected(CLIENT_EVENTS.roomLeave, {});
    useIdentity.getState().forgetSeat(code);
    router.replace('/', { transitionTypes: SESSION_CLOSE });
  };

  const isHost = !!room && room.youId === room.hostId;
  const pick = () => setPicking(true);
  const tag = (seat: LobbySeat) => (
    <BenchTag
      key={seat.id}
      seat={seat}
      you={seat.id === room?.youId}
      host={seat.id === room?.hostId}
      onKick={isHost && seat.id !== room?.youId ? () => setKicking(seat) : undefined}
      onPick={seat.id === room?.youId ? pick : undefined}
    />
  );
  const notice = room && reassignedNotice(room, reassigned);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:max-w-none lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <ViewTransition {...HEADER_TRANSITION}>
        <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:px-10 lg:pt-6">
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
        className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-1 lg:grid-rows-[minmax(0,1fr)]"
      >
        <div className="flex flex-col lg:contents">
          <div
            style={sessionPart('lobby-board', 'above')}
            className="lg:z-20 lg:col-start-1 lg:row-start-1 lg:self-start lg:justify-self-start lg:pt-2 lg:pl-10"
          >
            <RoomCodeBoard code={code} className="px-5 lg:px-0" />
          </div>
          <ViewTransition {...CHAMBER_TRANSITION}>
            <Chamber
              benches={lobbyBenches(room)}
              seat={{ avatar: you?.avatar ?? null, name: you?.name ?? '' }}
              lit={!!room && room.seats.length >= MIN_PLAYERS}
              tags={
                room
                  ? {
                      label: `Players ${room.seats.length}/${MAX_PLAYERS}`,
                      seat: yourSeat && tag(yourSeat),
                      benches: benchSeats(room).map(tag),
                      className: 'max-lg:hidden',
                    }
                  : undefined
              }
              className="-mt-2 h-[38dvh] max-h-[26rem] min-h-56 w-full sm:h-[44dvh] sm:max-h-[32rem] lg:col-start-1 lg:row-start-1 lg:mt-0 lg:mb-28 lg:h-auto lg:max-h-none lg:min-h-0"
            />
          </ViewTransition>
        </div>

        <div
          style={sessionPart('lobby-panel', 'right')}
          className="px-5 pt-4 lg:pointer-events-none lg:z-10 lg:col-start-1 lg:row-start-1 lg:min-h-0 lg:p-0"
        >
          <div
            aria-busy={!room || undefined}
            className="flex flex-col gap-7 sm:max-lg:mx-auto sm:max-lg:max-w-lg sm:max-lg:p-8 sm:max-lg:deco-frame lg:relative lg:h-full lg:justify-between lg:gap-4"
          >
            {notice && (
              <p
                role="status"
                className="rounded-card border border-brass/40 bg-ink-900 px-4 py-3 text-center text-sm text-paper lg:absolute lg:inset-x-0 lg:bottom-14 lg:mx-auto lg:w-fit lg:max-w-xs lg:translate-y-1/2 xl:max-w-md"
              >
                {notice}
              </p>
            )}
            <InviteActions
              code={code}
              className="lg:pointer-events-auto lg:w-[25rem] lg:self-end lg:pt-2 lg:pr-10 xl:w-[29rem]"
            />
            {room ? (
              <>
                <RollCall room={room} onKick={setKicking} onPick={pick} />
                <StartBar
                  room={room}
                  onStart={() => send(CLIENT_EVENTS.gameStart, {})}
                  starting={pending}
                  className="lg:pointer-events-auto lg:h-28 lg:shrink-0 lg:border-t lg:border-brass/30 lg:bg-ink-950 lg:px-10"
                />
              </>
            ) : (
              <p role="status" className="text-center text-sm text-paper-muted lg:pb-10">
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
      {room && <CharacterDialog room={room} open={picking} onClose={() => setPicking(false)} />}
    </div>
  );
}
