import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { ADMIN_RANGES, type AdminRange } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';
import { useAdminData } from '../hooks/useAdminData';
import { ADMIN_ERROR_COPY } from '../utils/api';
import { duration } from '../utils/format';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';
import { Outcomes } from './Outcomes';
import { RoomsList } from './RoomsList';
import { StatTiles } from './StatTiles';

const HOUR = 3_600_000;

/** Axis ticks and bar width per range: 24 hourly bars, or 28 six-hour bars. */
const RANGE: Record<AdminRange, { label: string; stepHours: number; barMs: number }> = {
  '24h': { label: '24 hours', stepHours: 6, barMs: HOUR },
  '7d': { label: '7 days', stepHours: 24, barMs: 6 * HOUR },
};

type Props = { token: string; onLock: () => void; onBadToken: () => void };

export function Dashboard({ token, onLock, onBadToken }: Props) {
  const [range, setRange] = useState<AdminRange>('24h');
  const { overview, rooms, history, error, closeRoom } = useAdminData(token, range, onBadToken);
  // Until the new range arrives, the old charts stay up (dimmed) with their own axes.
  const stale = history !== null && history.range !== range;
  const { stepHours, barMs } = RANGE[history?.range ?? range];
  const chart = history && {
    points: history.points,
    from: history.from,
    to: history.to,
    stepHours,
  };

  return (
    <div className="flex flex-col gap-8 py-8">
      <header className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
            Admin
          </h1>
          <p className="text-sm text-paper-muted">
            {overview
              ? `Server up ${duration(overview.now - overview.startedAt)}. Refreshes every 10s.`
              : 'Loading...'}
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<LockKeyhole aria-hidden className="size-5" />}
          onClick={onLock}
        >
          Lock
        </Button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-card bg-fascist-deep/40 px-4 py-3 text-paper ring-1 ring-fascist/50 ring-inset"
        >
          {ADMIN_ERROR_COPY[error]}
        </p>
      )}

      <StatTiles overview={overview} />

      <section aria-labelledby="history-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="history-title"
            className="font-display text-2xl font-black tracking-tight uppercase"
          >
            History
          </h2>
          <div
            role="group"
            aria-label="Range"
            className="flex rounded-pill bg-ink-900 p-1 ring-1 ring-brass/20 ring-inset"
          >
            {ADMIN_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === range}
                onClick={() => setRange(r)}
                className={cn(
                  'min-h-10 cursor-pointer rounded-pill px-4 text-sm font-semibold transition-colors',
                  r === range ? 'bg-brass text-ink-950' : 'text-paper-muted hover:text-paper',
                )}
              >
                {RANGE[r].label}
              </button>
            ))}
          </div>
        </div>

        {chart ? (
          <div
            aria-busy={stale || undefined}
            className={cn('grid gap-3 transition-opacity lg:grid-cols-2', stale && 'opacity-50')}
          >
            <LineChart
              title="Players online"
              series={[
                { key: 'sockets', label: 'Online', tone: 'text-brass' },
                { key: 'seated', label: 'In a seat', tone: 'text-liberal' },
              ]}
              bucketMs={history.bucketMs}
              {...chart}
            />
            <LineChart
              title="Rooms open"
              series={[
                { key: 'rooms', label: 'Rooms', tone: 'text-jade' },
                { key: 'games', label: 'Games', tone: 'text-fascist' },
              ]}
              bucketMs={history.bucketMs}
              {...chart}
            />
            <BarChart
              title="Rooms made"
              series={[{ key: 'roomsCreated', label: 'Rooms made', tone: 'text-brass' }]}
              barMs={barMs}
              {...chart}
            />
            <BarChart
              title="Games"
              series={[
                { key: 'gamesStarted', label: 'Started', tone: 'text-liberal' },
                { key: 'gamesFinished', label: 'Finished', tone: 'text-fascist' },
              ]}
              barMs={barMs}
              {...chart}
            />
            <Outcomes outcomes={history.outcomes} />
          </div>
        ) : (
          <p className="text-paper-muted">Loading history...</p>
        )}
      </section>

      <RoomsList rooms={rooms} now={overview?.now ?? 0} onClose={(code) => void closeRoom(code)} />
    </div>
  );
}
