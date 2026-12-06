import type { CSSProperties } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { quorumStatus } from '../../utils/quorum';
import { ActionBar } from '../ActionBar';

type Props = { room: RoomView; onStart: () => void; starting: boolean; className?: string };

/**
 * The quorum and the host's Start; everyone else sees who they are waiting on. Stacked on phones;
 * on desktop a row, the quorum on the left and the action on the right, like the game's bottom bar.
 */
export function StartBar({ room, onStart, starting, className }: Props) {
  const host = room.seats.find((s) => s.id === room.hostId);

  return (
    <ActionBar
      className={cn(
        'flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8',
        className,
      )}
    >
      <QuorumLamps count={room.seats.length} status={quorumStatus(room)} />
      {room.youId === room.hostId ? (
        <Button
          size="lg"
          onClick={onStart}
          loading={starting}
          className="w-full lg:w-auto lg:min-w-80"
        >
          Start game
        </Button>
      ) : (
        <p className="grid min-h-14 place-items-center rounded-pill border border-ink-700 field-engraved px-5 py-2 text-center font-display text-lg leading-tight font-bold tracking-wide text-paper uppercase lg:min-w-80 lg:px-8">
          <span className="min-w-0 break-words">
            Waiting on <span className="text-brass">{host?.name ?? 'the host'}</span> to start
          </span>
        </p>
      )}
    </ActionBar>
  );
}

/**
 * A desk lamp per seat, lit in join order, with the minimum to start marked after the fifth and
 * the head count beside it.
 */
function QuorumLamps({ count, status }: { count: number; status: string }) {
  const quorum = count >= MIN_PLAYERS;
  const lamp = (i: number) => (
    <span key={i} className="quorum-lamp size-3.5 sm:size-4">
      {i < count && (
        <span
          style={{ '--i': i } as CSSProperties}
          className={cn(
            'quorum-glow transition-[scale,opacity] duration-300 ease-spring starting:scale-0 starting:opacity-0',
            quorum && 'quorum-shimmer',
          )}
        />
      )}
    </span>
  );
  const seats = Array.from({ length: MAX_PLAYERS }, (_, i) => i);

  return (
    <div className="flex flex-col items-center gap-2.5 lg:items-start">
      <div aria-hidden className="flex items-center gap-2.5 sm:gap-3">
        {seats.slice(0, MIN_PLAYERS).map(lamp)}
        <span className="mx-1 h-5 w-px bg-brass/60" />
        {seats.slice(MIN_PLAYERS).map(lamp)}
      </div>
      <p
        aria-live="polite"
        className="flex items-center gap-2 font-display text-[0.625rem] font-semibold tracking-[0.24em] uppercase"
      >
        <span className={quorum ? 'text-brass' : 'text-paper-muted'}>{MIN_PLAYERS} to start</span>
        <span aria-hidden className="size-1 rotate-45 bg-brass/70" />
        <span className="text-paper">{status}</span>
      </p>
    </div>
  );
}
