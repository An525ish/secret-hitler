import type { PlayerView, TableView } from '@secret-hitler/core';
import { Badge } from '@/shared/components/ui';
import { SoundToggle } from '@/features/identity';
import {
  BigMoments,
  BoardSummary,
  LogList,
  PlayerGrid,
  VoteReveal,
  WIN_REASON,
  headline,
  nameOf,
} from '@/features/game';

type Props = { table: TableView; game: PlayerView };

/** Landscape board: tracks and the current government on the left, players and log on the right. */
export function TableBoard({ table, game }: Props) {
  const title = headline(game, null);
  const over = game.phase === 'gameOver';

  return (
    <div className="@container h-dvh">
      <main
        id="main"
        className="grid h-full grid-rows-[auto_minmax(0,1fr)] gap-6 p-6 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] @4xl:grid-rows-1"
      >
        <section aria-label="Current government" className="flex min-h-0 flex-col gap-5">
          <header className="flex items-baseline justify-between gap-4">
            <h1 className="min-w-0 font-display text-4xl font-black tracking-wide uppercase @4xl:text-5xl">
              {title}
            </h1>
            <p className="shrink-0 font-display text-2xl font-bold tracking-widest text-paper-muted">
              <span className="sr-only">Room </span>
              {table.code}
            </p>
            <SoundToggle />
          </header>

          {over ? (
            game.winReason && (
              <p className="text-2xl text-paper-muted">{WIN_REASON[game.winReason]}</p>
            )
          ) : (
            <Government game={game} />
          )}

          <BoardSummary board={game.board} compact={false} className="max-w-3xl gap-3" />

          {!over && <VoteReveal game={game} />}
        </section>

        <section aria-label="Table" className="flex min-h-0 flex-col gap-4">
          <PlayerGrid room={table} game={game} className="@4xl:grid-cols-2" />
          <LogList game={game} label="Game log" follow className="min-h-24 flex-1" />
        </section>
      </main>
      <BigMoments game={game} />
      <p aria-live="polite" className="sr-only">
        {title}
      </p>
    </div>
  );
}

function Government({ game }: { game: PlayerView }) {
  if (!game.presidentId) return null;
  return (
    <dl className="flex flex-wrap gap-6 text-2xl">
      <div className="flex items-center gap-3">
        <dt>
          <Badge kind="president" />
        </dt>
        <dd className="font-semibold">{nameOf(game, game.presidentId)}</dd>
      </div>
      {game.chancellorId && (
        <div className="flex items-center gap-3">
          <dt>
            <Badge kind="chancellor" />
          </dt>
          <dd className="font-semibold">{nameOf(game, game.chancellorId)}</dd>
        </div>
      )}
    </dl>
  );
}
