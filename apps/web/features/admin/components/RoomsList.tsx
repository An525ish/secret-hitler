import type { AdminRoom } from '@secret-hitler/core';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { HoldButton } from '@/shared/components/ui/HoldButton';
import { cn } from '@/shared/utils/cn';
import { ago, PHASE_LABEL } from '../utils/format';

type Props = {
  rooms: AdminRoom[] | null;
  /** Server time, so "made 5m ago" doesn't drift with this device's clock. */
  now: number;
  onClose: (code: string) => void;
};

function Room({ room, now, onClose }: { room: AdminRoom; now: number; onClose: Props['onClose'] }) {
  return (
    <li
      aria-label={`Room ${room.code}`}
      className="flex flex-col gap-3 rounded-card bg-ink-900 p-4 ring-1 ring-brass/15 ring-inset"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-3xl leading-none font-bold tracking-[0.2em] text-brass">
            {room.code}
          </span>
          <span className="text-xs text-paper-muted">
            Made {ago(now - room.createdAt)}, active {ago(now - room.lastActivity)}
          </span>
        </div>
        <span
          className={cn(
            'rounded-pill px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset',
            room.phase === 'lobby' ? 'text-paper-muted ring-ink-600' : 'text-jade ring-jade/60',
          )}
        >
          {PHASE_LABEL[room.phase]}
        </span>
      </div>

      {room.policies && (
        <p className="flex gap-4 text-sm tabular-nums">
          <span className="text-liberal">Liberal {room.policies.liberal}/5</span>
          <span className="text-fascist">Fascist {room.policies.fascist}/6</span>
        </p>
      )}

      <ul aria-label="Players" className="flex flex-wrap gap-x-3 gap-y-2">
        {room.players.map((p) => (
          <li
            key={p.name}
            className={cn('flex min-w-0 items-center gap-1.5', !p.connected && 'opacity-60')}
          >
            <Avatar avatar={p.avatar} size="sm" />
            <span className="truncate text-sm">{p.name}</span>
            {p.host && <Badge kind="host" iconOnly />}
            {!p.connected && <Badge kind="away" iconOnly />}
          </li>
        ))}
      </ul>

      <HoldButton onConfirm={() => onClose(room.code)} className="w-full">
        Close {room.code}
      </HoldButton>
    </li>
  );
}

export function RoomsList({ rooms, now, onClose }: Props) {
  return (
    <section aria-labelledby="rooms-title" className="flex flex-col gap-3">
      <h2 id="rooms-title" className="font-display text-2xl font-black tracking-tight uppercase">
        Rooms {rooms && <span className="text-paper-muted tabular-nums">{rooms.length}</span>}
      </h2>
      {rooms?.length === 0 && <p className="text-paper-muted">No rooms open right now.</p>}
      {rooms && rooms.length > 0 && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rooms.map((room) => (
            <Room key={room.code} room={room} now={now} onClose={onClose} />
          ))}
        </ul>
      )}
    </section>
  );
}
