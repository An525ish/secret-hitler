'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import type { PlayerView, RoomView } from '@secret-hitler/core';
import { useIdentity, useIdentityHydrated } from '@/features/identity';
import { TutorialOverlay } from '@/features/tutorial';
import { useClaimHold } from '../hooks/useClaimHold';
import { useMomentQueue } from '../hooks/useMomentQueue';
import { useTurnPick } from '../hooks/useTurnPick';
import type { Opener } from '../types';
import { shotFor } from '../utils/camera';
import { closeUpFor, lastInvestigationIndex } from '../utils/closeUp';
import { turnActions, turnKey } from '../utils/view';
import { CloseUpHost } from './closeups/CloseUpHost';
import { BoardsPanel } from './frame/BoardsPanel';
import { CaptionFade } from './frame/CaptionFade';
import { GameFrame } from './frame/GameFrame';
import { GameLog } from './frame/GameLog';
import { GameMenu } from './frame/GameMenu';
import { PrimaryAction } from './frame/PrimaryAction';
import { RoleHost } from './frame/RoleHost';
import { TurnBanner } from './frame/TurnBanner';
import { MomentHost } from './moments/MomentHost';
import { MomentPoster } from './moments/MomentPoster';
import { Stage } from './stage/Stage';

type Props = { room: RoomView; game: PlayerView };

/**
 * A seat's game screen: the chamber filling the screen between the two policy rails, the turn
 * line (top-centre on phones and at game over, on the carpet on medium and wide), the menu
 * top-right, your close-up rising over it (the replay lowers to its title row), the commit
 * floating at the bottom and the log button under the Fascist rail.
 * Big moments, the role and the tutorial sit on top. Sheets keep their open state to themselves
 * and the room opens them through stable callbacks, so opening one never re-renders the stage.
 */
export function Game({ room, game }: Props) {
  // Claims never start a turn, so one landing keeps the open tray and its pick.
  const turnId = turnKey(game);
  const claimHold = useClaimHold(game);
  // Starts at the newest result, so a refresh never shows an old investigation again.
  const [seenInvestigation, setSeenInvestigation] = useState(() => lastInvestigationIndex(game));
  const turn = useTurnPick(game, turnId);
  const moments = useMomentQueue(game);
  const hydrated = useIdentityHydrated();
  const tutorialSeen = useIdentity((s) => s.tutorialSeen);
  const markTutorialSeen = useIdentity((s) => s.markTutorialSeen);
  const showTutorial = hydrated && !tutorialSeen && game.phase !== 'gameOver';
  const boards = useRef<Opener>(null);
  const role = useRef<Opener>(null);
  const onBoards = useCallback(() => boards.current?.open(), []);
  const onRole = useCallback(() => role.current?.open(), []);
  const [replayHidden, setReplayHidden] = useState(false);
  const over = game.phase === 'gameOver';

  // A cast ballot keeps its vote tray, under the turn it opened in, until the fly-out ends; a
  // claim the server took keeps its tray until its stamp has been seen.
  const closeUp = turn.cast
    ? 'vote'
    : (closeUpFor({ game, seenInvestigation }) ?? (claimHold === null ? null : 'claims'));
  // The dossier covers any later turn until it is closed, so that turn's commit waits too.
  const commit = closeUp !== 'investigation';
  const moment = moments.current;
  const shot = useMemo(() => shotFor({ game, viewer: game.viewerId, moment }), [game, moment]);

  return (
    <GameFrame
      closeUp={closeUp}
      phase={game.phase}
      replayHidden={over && replayHidden}
      board={game.board}
      onBoards={onBoards}
      overlay={
        <>
          <TutorialOverlay open={showTutorial} onDone={markTutorialSeen} />
          <RoleHost
            ref={role}
            game={game}
            youId={room.youId}
            roster={room.seats}
            held={showTutorial}
          />
        </>
      }
    >
      {({ tier, cover, boxHeight }) => {
        const captionMoment =
          moment && moments.cover === 'caption' ? (
            <MomentPoster
              key={moment.at}
              moment={moment}
              game={game}
              tier={tier}
              onDone={moments.skip}
            />
          ) : null;
        // At game over the roles are on the seats, so the turn line leaves the carpet for the top.
        const onTable = tier !== 'compact' && !over;
        return {
          menu: <GameMenu code={room.code} canEnd={room.youId === room.hostId && !over} />,
          stage: (
            <Stage
              game={game}
              roster={room.seats}
              shot={shot}
              yourTurn={turnActions(game).length > 0}
              cover={cover}
              picking={turn.picking}
              onBoards={onBoards}
              onRole={onRole}
              cue={onTable ? { tier, moment: captionMoment } : null}
              className="absolute inset-0"
            />
          ),
          tray: (
            <>
              <CloseUpHost
                key={turn.cast?.key ?? turnId}
                room={room}
                game={game}
                tier={tier}
                boxHeight={boxHeight}
                kind={closeUp}
                claimHold={claimHold}
                pick={turn.pick}
                onChoose={turn.choose}
                cast={turn.cast?.vote ?? null}
                onInvestigationClosed={() => setSeenInvestigation(lastInvestigationIndex(game))}
                replay={{ hidden: replayHidden, onToggle: () => setReplayHidden((h) => !h) }}
              />
              <MomentHost game={game} tier={tier} roster={room.seats} queue={moments} />
            </>
          ),
          banner: (
            <TurnBanner
              tier={tier}
              game={game}
              face={onTable ? 'live' : 'hud'}
              moment={onTable ? null : captionMoment}
            />
          ),
          caption: (
            <CaptionFade
              tier={tier}
              game={game}
              hostId={room.hostId}
              primary={
                commit ? (
                  <PrimaryAction
                    tier={tier}
                    game={game}
                    hostId={room.hostId}
                    pick={turn.pick}
                    onAccepted={turn.clear}
                  />
                ) : null
              }
            />
          ),
          log: <GameLog game={game} />,
          sheets: <BoardsPanel ref={boards} board={game.board} tier={tier} />,
        };
      }}
    </GameFrame>
  );
}
