import { Fragment } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { ActionBar } from '../ActionBar';

type Props = { room: RoomView; onStart: () => void; starting: boolean };

const plural = (n: number) => `${n} more ${n === 1 ? 'player' : 'players'}`;

/** The quorum and the host's Start; everyone else sees who they are waiting on. */
export function StartBar({ room, onStart, starting }: Props) {
  const count = room.seats.length;
  const missing = MIN_PLAYERS - count;
  const host = room.seats.find((s) => s.id === room.hostId);

  return (
    <ActionBar className="flex flex-col gap-3">
      <Quorum count={count} />
      {room.youId === room.hostId ? (
        <Button size="lg" onClick={onStart} loading={starting} className="w-full">
          Start game
        </Button>
      ) : (
        <p className="grid min-h-14 place-items-center rounded-pill border border-ink-700 px-4 text-center font-display text-lg font-bold tracking-wide text-paper uppercase">
          Waiting on {host?.name ?? 'the host'}
        </p>
      )}
      <p className="text-center text-sm text-paper-muted" aria-live="polite">
        {missing > 0
          ? `Need ${plural(missing)} to start.`
          : room.youId === room.hostId
            ? `${count} players. Everyone in?`
            : `${count} players in.`}
      </p>
    </ActionBar>
  );
}

/** A lamp per seat, lit for each player in, with a gold mark after the minimum to start. */
function Quorum({ count }: { count: number }) {
  return (
    <div aria-hidden className="flex items-center justify-center gap-2">
      {Array.from({ length: MAX_PLAYERS }, (_, i) => (
        <Fragment key={i}>
          {i === MIN_PLAYERS && <span className="mx-1 h-4 w-px bg-brass/70" />}
          <span className="relative size-2.5 rotate-45 bg-ink-700">
            {i < count && (
              <span className="absolute inset-0 foil-surface transition-[scale,opacity] duration-300 ease-spring starting:scale-0 starting:opacity-0" />
            )}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
