import { MIN_PLAYERS, type TableView } from '@secret-hitler/core';
import { Avatar, QrCode } from '@/shared/components/ui';
import { joinUrl } from '@/shared/utils/urls';

/** Before the game: the code and a QR big enough to scan from the couch. */
export function TableLobby({ table }: { table: TableView }) {
  const missing = MIN_PLAYERS - table.seats.length;
  const host = table.seats.find((s) => s.id === table.hostId)?.name ?? 'the host';

  return (
    <main
      id="main"
      className="@container mx-auto flex min-h-dvh max-w-6xl flex-col justify-center gap-10 p-8"
    >
      <div className="flex flex-col items-center gap-10 @3xl:flex-row @3xl:items-center">
        <QrCode
          value={joinUrl(location.origin, table.code)}
          label={`QR code to join room ${table.code}`}
          className="size-64 shrink-0"
        />
        <div className="flex min-w-0 flex-col gap-4 text-center @3xl:text-left">
          <p className="text-xl text-paper-muted">Scan to join, or enter the code</p>
          <h1 className="font-display text-9xl leading-none font-black tracking-[0.2em] text-brass">
            <span className="sr-only">Room code </span>
            {table.code}
          </h1>
          <p className="text-xl text-paper-muted" aria-live="polite">
            {missing > 0
              ? `Need ${missing} more ${missing === 1 ? 'player' : 'players'}.`
              : `Waiting on ${host} to start.`}
          </p>
        </div>
      </div>

      <ul aria-label="Players" className="flex flex-wrap justify-center gap-3">
        {table.seats.map((s) => (
          <li
            key={s.id}
            className="flex items-center gap-3 rounded-pill border border-ink-700 bg-ink-900 py-2 pr-5 pl-2"
          >
            <Avatar name={s.name} avatar={s.avatar} />
            <span className="text-xl font-medium">{s.name}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
