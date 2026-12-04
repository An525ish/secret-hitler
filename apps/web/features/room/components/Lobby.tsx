'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MonitorUp, Share2, UserX } from 'lucide-react';
import {
  CLIENT_EVENTS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type LobbySeat,
  type RoomView,
} from '@secret-hitler/core';
import {
  Avatar,
  BUTTON_BASE,
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  Badge,
  Button,
  Dialog,
  QrCode,
  Sheet,
} from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { toast } from '@/shared/lib/toast';
import { cn } from '@/shared/utils/cn';
import { joinUrl } from '@/shared/utils/urls';
import { useIdentity } from '@/features/identity';
import { shareRoom } from '../utils/shareRoom';

export function Lobby({ room }: { room: RoomView }) {
  const router = useRouter();
  const [kicking, setKicking] = useState<LobbySeat | null>(null);
  const { send, pending } = useIntent();
  const isHost = room.youId === room.hostId;
  const host = room.seats.find((s) => s.id === room.hostId);
  const missing = MIN_PLAYERS - room.seats.length;

  const kick = (seat: LobbySeat) => {
    setKicking(null);
    send(CLIENT_EVENTS.lobbyKick, { playerId: seat.id });
  };

  const leave = () =>
    send(CLIENT_EVENTS.roomLeave, {}, () => {
      useIdentity.getState().forgetSeat(room.code);
      router.push('/');
    });

  const share = async () => {
    const outcome = await shareRoom(room.code);
    if (outcome === 'copied') toast('Link copied. Send it to your friends.');
    if (outcome === 'failed') toast(`Share the code ${room.code} instead.`, 'error');
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <main id="main" className="flex flex-1 flex-col gap-8 px-4 pt-safe pb-8">
        <header className="flex flex-col items-center gap-2 pt-6 text-center">
          <p className="text-sm font-medium text-paper-muted">Room code</p>
          <p className="font-display text-7xl leading-none font-black tracking-[0.2em] text-brass">
            <span className="sr-only">Room code </span>
            {room.code}
          </p>
          <Button
            variant="secondary"
            icon={<Share2 aria-hidden className="size-5" />}
            onClick={share}
          >
            Invite players
          </Button>
          <QrCode
            value={joinUrl(location.origin, room.code)}
            label={`QR code to join room ${room.code}`}
            className="mt-2 size-40"
          />
          <p className="text-sm text-paper-muted">Scan to join</p>
          <Link
            href={`/table/${room.code}`}
            target="_blank"
            rel="noopener"
            className={cn(BUTTON_BASE, BUTTON_VARIANTS.ghost, BUTTON_SIZES.md)}
          >
            <MonitorUp aria-hidden className="size-5" />
            Open table view
          </Link>
        </header>

        <section aria-labelledby="players-heading" className="flex flex-col gap-3">
          <h2
            id="players-heading"
            className="flex justify-between font-display text-xl font-bold tracking-wide uppercase"
          >
            Players
            <span className="text-paper-muted">
              {room.seats.length}/{MAX_PLAYERS}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {room.seats.map((seat) => (
              <li
                key={seat.id}
                className="flex min-h-16 items-center gap-3 rounded-card border border-ink-700 bg-ink-900 py-2 pr-2 pl-3"
              >
                <Avatar name={seat.name} avatar={seat.avatar} />
                <span className="min-w-0 flex-1 truncate text-lg font-medium">{seat.name}</span>
                <span className="flex shrink-0 gap-1">
                  {seat.id === room.youId && <Badge kind="you" />}
                  {seat.id === room.hostId && <Badge kind="host" />}
                  {!seat.connected && <Badge kind="away" />}
                </span>
                {isHost && seat.id !== room.youId && (
                  <button
                    type="button"
                    aria-label={`Kick ${seat.name}`}
                    onClick={() => setKicking(seat)}
                    className="grid size-11 shrink-0 place-items-center rounded-pill text-paper-muted hover:bg-ink-800 hover:text-fascist"
                  >
                    <UserX aria-hidden className="size-5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <Button variant="ghost" onClick={leave} disabled={pending} className="self-center">
            Leave room
          </Button>
        </section>
      </main>

      <Sheet
        title={isHost ? 'Ready when you are' : `Waiting on ${host?.name ?? 'the host'}`}
        className="sticky bottom-0"
      >
        {isHost ? (
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              onClick={() => send(CLIENT_EVENTS.gameStart, {})}
              loading={pending}
              // disabled={missing > 0}
            >
              Start game
            </Button>
            <p className="text-center text-sm text-paper-muted" aria-live="polite">
              {missing > 0
                ? `Need ${missing} more ${missing === 1 ? 'player' : 'players'} to start.`
                : `${room.seats.length} players. Everyone in?`}
            </p>
          </div>
        ) : (
          <p className="text-center text-paper-muted">
            The host starts the game once 5 to 10 players are in.
          </p>
        )}
      </Sheet>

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
