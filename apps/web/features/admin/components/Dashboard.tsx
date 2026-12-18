import { useState } from 'react';
import { LockKeyhole, Pause, Play, RefreshCw, ShieldCheck } from 'lucide-react';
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
import { SectionHeading } from './Section';
import { StatTiles } from './StatTiles';

const HOUR = 3_600_000;
const CLOCK = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

/** Axis ticks and bar width per range: 24 hourly bars, or 28 six-hour bars. */
const RANGE: Record<AdminRange, { label: string; stepHours: number; barMs: number }> = {
  '24h': { label: '24 hours', stepHours: 6, barMs: HOUR },
  '7d': { label: '7 days', stepHours: 24, barMs: 6 * HOUR },
};

type Props = { token: string; onLock: () => void; onBadToken: () => void };

export function Dashboard({ token, onLock, onBadToken }: Props) {
  const [range, setRange] = useState<AdminRange>('24h');
  const [auto, setAuto] = useState(true);
  const { overview, rooms, history, error, syncing, syncedAt, sync, closeRoom } = useAdminData(
    token,
    range,
    auto,
    onBadToken,
  );
  // Until the new range arrives, the old charts stay up (dimmed) with their own axes.
  const stale = history !== null && history.range !== range;
  const { stepHours, barMs } = RANGE[history?.range ?? range];
  const chart = history && {
    points: history.points,
    from: history.from,
    to: history.to,
    stepHours,
  };

  // Nothing is drawn until the server has accepted the token: a wrong one never sees the panel.
  if (!overview) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 py-12">
        {error ? (
          <>
            <p
              role="alert"
              className="rounded-card bg-fascist-deep/40 px-4 py-3 text-paper ring-1 ring-fascist/50 ring-inset"
            >
              {ADMIN_ERROR_COPY[error]}
            </p>
            <Button loading={syncing} onClick={() => void sync()}>
              Try again
            </Button>
            <Button variant="secondary" onClick={onLock}>
              Back to sign in
            </Button>
          </>
        ) : (
          <p role="status" className="flex items-center gap-3 text-paper-muted">
            <ShieldCheck aria-hidden className="size-5 text-brass" />
            Checking access...
          </p>
        )}
      </div>
    );
  }

  const online = !error;
  const status = !online ? 'Offline' : auto ? 'Live' : 'Paused';

  return (
    <div className="flex flex-col gap-8 py-6 sm:py-8">
      <header className="flex flex-col gap-4 border-b border-brass/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-[0.18em] text-brass uppercase">
            Secret Hitler &middot; Control room
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
              Admin
            </h1>
            <span
              role="status"
              className={cn(
                'inline-flex items-center gap-2 rounded-pill px-3 py-1 text-xs font-semibold ring-1 ring-inset',
                !online
                  ? 'text-fascist ring-fascist/60'
                  : auto
                    ? 'text-jade ring-jade/60'
                    : 'text-paper-muted ring-ink-600',
              )}
            >
              <span aria-hidden className="size-2 rounded-pill bg-current" />
              {status}
            </span>
          </div>
          <p className="text-sm text-paper-muted tabular-nums">
            Server up {duration(overview.now - overview.startedAt)}
            {syncedAt && ` \u00b7 synced ${CLOCK.format(syncedAt)}`}
            {auto ? ' \u00b7 auto-refresh 10s' : ' \u00b7 auto-refresh off'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={syncing}
            icon={<RefreshCw aria-hidden className="size-5" />}
            onClick={() => void sync()}
          >
            Sync
          </Button>
          <Button
            variant="secondary"
            aria-pressed={!auto}
            icon={
              auto ? (
                <Pause aria-hidden className="size-5" />
              ) : (
                <Play aria-hidden className="size-5" />
              )
            }
            onClick={() => setAuto((a) => !a)}
          >
            {auto ? 'Pause' : 'Resume'}
          </Button>
          <Button
            variant="ghost"
            icon={<LockKeyhole aria-hidden className="size-5" />}
            onClick={onLock}
          >
            Lock
          </Button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-card bg-fascist-deep/40 px-4 py-3 text-paper ring-1 ring-fascist/50 ring-inset"
        >
          {ADMIN_ERROR_COPY[error]} Showing the last data received.
        </p>
      )}

      <StatTiles overview={overview} />

      <section aria-labelledby="history-title" className="flex flex-col gap-4">
        <SectionHeading id="history-title" title="History">
          <div
            role="group"
            aria-label="Range"
            className="flex rounded-pill bg-ink-900 p-1 ring-1 ring-ink-700 ring-inset"
          >
            {ADMIN_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === range}
                onClick={() => setRange(r)}
                className={cn(
                  'min-h-9 cursor-pointer rounded-pill px-4 text-sm font-semibold transition-colors',
                  r === range ? 'bg-brass text-ink-950' : 'text-paper-muted hover:text-paper',
                )}
              >
                {RANGE[r].label}
              </button>
            ))}
          </div>
        </SectionHeading>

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
