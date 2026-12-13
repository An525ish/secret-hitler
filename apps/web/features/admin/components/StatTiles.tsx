import type { AdminOverview } from '@secret-hitler/core';

type Tile = { label: string; value: number | string; note?: string };

function Group({ title, tiles }: { title: string; tiles: Tile[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xs font-semibold tracking-[0.12em] text-paper-muted uppercase">
        {title}
      </h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col gap-1 rounded-card bg-ink-900 px-4 py-3 ring-1 ring-brass/15 ring-inset"
          >
            <dt className="text-sm text-paper-muted">{tile.label}</dt>
            <dd className="font-display text-3xl leading-none font-black tabular-nums">
              {tile.value}
            </dd>
            {tile.note && <dd className="text-xs text-paper-muted">{tile.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

const DASH = '...';

export function StatTiles({ overview }: { overview: AdminOverview | null }) {
  const live = overview?.live;
  const day = overview?.last24h;
  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Right now"
        tiles={[
          { label: 'Online', value: live?.sockets ?? DASH, note: 'open tabs' },
          {
            label: 'In a seat',
            value: live?.seated ?? DASH,
            ...(live && { note: `${live.connected} connected` }),
          },
          { label: 'Rooms open', value: live?.rooms ?? DASH },
          { label: 'Games running', value: live?.games ?? DASH },
        ]}
      />
      <Group
        title="Last 24 hours"
        tiles={[
          { label: 'Rooms made', value: day?.roomsCreated ?? DASH },
          { label: 'Games started', value: day?.gamesStarted ?? DASH },
          { label: 'Games finished', value: day?.gamesFinished ?? DASH },
          {
            label: 'Server',
            value: overview ? `${overview.heapMb} MB` : DASH,
            ...(overview && { note: `event loop p99 ${overview.eventLoopP99Ms} ms` }),
          },
        ]}
      />
    </div>
  );
}
