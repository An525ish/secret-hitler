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
    <div className="@container h-dvh overflow-x-clip">
      <main
        id="main"
        className="grid h-full grid-rows-[auto_minmax(0,1fr)] gap-5 p-6 @4xl:gap-6 @4xl:px-10"
      >
        <header className="flex items-baseline justify-between gap-4">
          <h1 className="min-w-0 font-display text-4xl font-black tracking-wide uppercase @4xl:text-6xl">
            {title}
          </h1>
          <p className="shrink-0 font-display text-2xl font-bold tracking-[0.3em] text-brass @4xl:text-4xl">
            <span className="sr-only">Room </span>
            {table.code}
          </p>
          <SoundToggle />
        </header>

        <div className="grid min-h-0 gap-6 overflow-y-auto @4xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,17rem)] @4xl:overflow-visible @7xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_minmax(0,20rem)] @7xl:gap-8 @[100rem]:grid-cols-[minmax(0,28rem)_minmax(0,1fr)_minmax(0,26rem)] @[100rem]:gap-10">
          <BoardSummary board={game.board} compact={false} className="gap-3 @4xl:self-start" />

          <section aria-label="Current government" className="flex min-h-96 min-w-0 flex-col gap-3">
            {over ? (
              game.winReason && (
                <p className="text-center text-2xl text-paper-muted">{WIN_REASON[game.winReason]}</p>
              )
            ) : (
              <Government game={game} />
            )}
            <PlayerGrid room={table} game={game} className="min-h-0 flex-1" />
          </section>

          <section aria-label="Table" className="flex min-h-0 flex-col gap-4">
            {!over && <VoteReveal game={game} />}
            <LogList game={game} label="Game log" follow className="max-h-full" />
          </section>
        </div>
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
    <dl className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-xl @4xl:text-2xl">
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
