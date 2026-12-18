import type { ReactNode } from 'react';
import { Activity, DoorOpen, Swords, Users } from 'lucide-react';
import type { AdminOverview } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { CARD } from './Section';

type Tone = 'ok' | 'warn' | 'bad';

const TONE = { ok: 'text-jade', warn: 'text-brass', bad: 'text-fascist' } as const;
const TONE_LABEL = { ok: 'Healthy', warn: 'Busy', bad: 'Overloaded' } as const;

/** Event-loop lag is what the game feels: under 50 ms is smooth, over 200 ms players notice. */
const health = (p99: number): Tone => (p99 < 50 ? 'ok' : p99 < 200 ? 'warn' : 'bad');

const DASH = '...';

type HeroProps = {
  label: string;
  value: number | string;
  note?: ReactNode;
  icon: ReactNode;
  tone: string;
};

function Hero({ label, value, note, icon, tone }: HeroProps) {
  return (
    <div className={cn(CARD, 'flex flex-col gap-3 p-4')}>
      <div className="flex items-center justify-between">
        <dt className="text-sm text-paper-muted">{label}</dt>
        <span
          aria-hidden
          className={cn(
            'grid size-9 place-items-center rounded-card bg-ink-800 ring-1 ring-ink-700 ring-inset',
            tone,
          )}
        >
          {icon}
        </span>
      </div>
      <dd className="font-display text-5xl leading-none font-black tabular-nums">{value}</dd>
      <dd className="min-h-4 text-xs text-paper-muted">{note}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3">
      <dt className="text-xs text-paper-muted">{label}</dt>
      <dd className="font-display text-2xl leading-none font-black tabular-nums">{value}</dd>
    </div>
  );
}

export function StatTiles({ overview }: { overview: AdminOverview | null }) {
  const live = overview?.live;
  const day = overview?.last24h;
  const tone = overview ? health(overview.eventLoopP99Ms) : null;
  return (
    <div className="flex flex-col gap-3">
      <dl aria-label="Right now" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Hero
          label="Online"
          value={live?.sockets ?? DASH}
          note="open tabs"
          icon={<Users className="size-5" />}
          tone="text-brass"
        />
        <Hero
          label="Rooms open"
          value={live?.rooms ?? DASH}
          note={live && `${live.seated} in a seat, ${live.connected} connected`}
          icon={<DoorOpen className="size-5" />}
          tone="text-jade"
        />
        <Hero
          label="Games running"
          value={live?.games ?? DASH}
          note="in progress"
          icon={<Swords className="size-5" />}
          tone="text-fascist"
        />
        <Hero
          label="Server"
          value={overview ? `${overview.heapMb} MB` : DASH}
          note={
            overview &&
            tone && (
              <span className="flex flex-wrap items-center gap-x-1.5">
                <span aria-hidden className={cn('size-2 rounded-pill bg-current', TONE[tone])} />
                <span className={TONE[tone]}>{TONE_LABEL[tone]}</span>
                <span aria-hidden>&middot;</span>
                event loop p99 {overview.eventLoopP99Ms} ms
              </span>
            )
          }
          icon={<Activity className="size-5" />}
          tone={tone ? TONE[tone] : 'text-paper-muted'}
        />
      </dl>

      <section aria-label="Last 24 hours" className={cn(CARD, 'flex flex-col')}>
        <h2 className="px-4 pt-3 text-xs font-semibold tracking-[0.16em] text-paper-muted uppercase">
          Last 24 hours
        </h2>
        <dl className="grid grid-cols-3 divide-x divide-ink-700">
          <Stat label="Rooms made" value={day?.roomsCreated ?? DASH} />
          <Stat label="Games started" value={day?.gamesStarted ?? DASH} />
          <Stat label="Games finished" value={day?.gamesFinished ?? DASH} />
        </dl>
      </section>
    </div>
  );
}
