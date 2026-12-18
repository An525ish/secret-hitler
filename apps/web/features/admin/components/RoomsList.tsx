import type { AdminRoom } from '@secret-hitler/core';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { HoldButton } from '@/shared/components/ui/HoldButton';
import { cn } from '@/shared/utils/cn';
import { ago, PHASE_LABEL } from '../utils/format';
import { CARD, SectionHeading } from './Section';

type Props = {
  rooms: AdminRoom[] | null;
  /** Server time, so "made 5m ago" doesn't drift with this device's clock. */
  now: number;
  onClose: (code: string) => void;
};

function phaseTone(phase: AdminRoom['phase']): string {
  if (phase === 'lobby') return 'text-paper-muted ring-ink-600';
  if (phase === 'gameOver') return 'text-brass ring-brass/60';
  return 'text-jade ring-jade/60';
}

function Meter({
  label,
  value,
  max,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  tone: string;
}) {
  return (
    <div className="flex flex-1 flex-col gap-1">
      <span className="flex justify-between text-xs text-paper-muted">
        {label}
        <span className="text-paper tabular-nums">
          {value}/{max}
        </span>
      </span>
      <span aria-hidden className="h-1.5 overflow-hidden rounded-pill bg-ink-800">
        <span
          className={cn('block h-full rounded-pill', tone)}
          style={{ width: `${(value / max) * 100}%` }}
        />
      </span>
    </div>
  );
}

function Room({ room, now, onClose }: { room: AdminRoom; now: number; onClose: Props['onClose'] }) {
  const away = room.players.filter((p) => !p.connected).length;
  return (
    <li aria-label={`Room ${room.code}`} className={cn(CARD, 'flex flex-col gap-4 p-4')}>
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
            phaseTone(room.phase),
          )}
        >
          {PHASE_LABEL[room.phase]}
        </span>
      </div>

      {room.policies && (
        <div className="flex gap-4">
          <Meter label="Liberal" value={room.policies.liberal} max={5} tone="bg-liberal" />
          <Meter label="Fascist" value={room.policies.fascist} max={6} tone="bg-fascist" />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-xs text-paper-muted tabular-nums">
          {room.players.length} players{away > 0 && `, ${away} away`}
        </p>
        <ul aria-label="Players" className="flex flex-wrap gap-x-3 gap-y-2">
          {room.players.map((p) => (
            <li
              key={p.name}
              className={cn(
                'flex min-w-0 items-center gap-1.5 rounded-pill bg-ink-800/60 py-1 pr-3 pl-1',
                !p.connected && 'opacity-60',
              )}
            >
              <Avatar avatar={p.avatar} size="sm" />
              <span className="truncate text-sm">{p.name}</span>
              {p.host && <Badge kind="host" iconOnly />}
              {!p.connected && <Badge kind="away" iconOnly />}
            </li>
          ))}
        </ul>
      </div>

      <HoldButton variant="danger" onConfirm={() => onClose(room.code)} className="w-full">
        Close {room.code}
      </HoldButton>
    </li>
  );
}

export function RoomsList({ rooms, now, onClose }: Props) {
  return (
    <section aria-labelledby="rooms-title" className="flex flex-col gap-4">
      <SectionHeading id="rooms-title" title="Rooms" count={rooms?.length} />
      {rooms?.length === 0 && (
        <p className={cn(CARD, 'px-4 py-8 text-center text-paper-muted')}>
          No rooms open right now.
        </p>
      )}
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
