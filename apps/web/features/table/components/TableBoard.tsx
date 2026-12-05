import type { PlayerView, TableView } from '@secret-hitler/core';
import {
  BottomBar,
  GameFrame,
  MomentHost,
  MomentPoster,
  Replay,
  Stage,
  TopBar,
  VoteReveal,
  shotFor,
  useMomentQueue,
} from '@/features/game';

type Props = { table: TableView; game: PlayerView };

/**
 * The TV: the seats' letterbox and stage, seen from no seat. The camera directs itself. Nothing
 * here is private and nothing plays the game: no close-ups, no picks, no commit. At game over the
 * replay plays in a band over the bottom of the stage.
 */
export function TableBoard({ table, game }: Props) {
  const moments = useMomentQueue(game);
  const shot = shotFor({ game, viewer: null, selected: null, moment: moments.current });

  return (
    <GameFrame table closeUp={null} phase={game.phase}>
      {({ tier, cover }) => ({
        top: <TopBar tier={tier} game={game} code={table.code} surface="table" />,
        stage: (
          <Stage
            game={game}
            roster={table.seats}
            shot={shot}
            surface="table"
            yourTurn={false}
            cover={cover}
            className="absolute inset-0"
          />
        ),
        tray: (
          <>
            {game.phase === 'gameOver' && (
              <div className="absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--cover)*100%)] flex-col justify-end-safe overflow-hidden px-[2cqw] pb-[1cqh]">
                <Replay game={game} roster={table.seats} tier={tier} autoplay />
              </div>
            )}
            <MomentHost game={game} tier={tier} queue={moments} />
          </>
        ),
        bottom: (
          <BottomBar
            tier={tier}
            game={game}
            aside={game.phase === 'gameOver' ? null : <VoteReveal game={game} />}
            moment={
              moments.current && moments.cover === 'caption' ? (
                <MomentPoster
                  key={moments.current.at}
                  moment={moments.current}
                  game={game}
                  tier={tier}
                  onDone={moments.skip}
                />
              ) : null
            }
          />
        ),
      })}
    </GameFrame>
  );
}
