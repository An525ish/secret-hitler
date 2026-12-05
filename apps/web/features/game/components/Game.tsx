'use client';

import { useState } from 'react';
import type { PlayerView, RoomView } from '@secret-hitler/core';
import { useIdentity, useIdentityHydrated } from '@/features/identity';
import { TutorialOverlay } from '@/features/tutorial';
import { useMomentQueue } from '../hooks/useMomentQueue';
import { useTurnPick } from '../hooks/useTurnPick';
import { shotFor } from '../utils/camera';
import { closeUpFor, lastInvestigationIndex } from '../utils/closeUp';
import { turnActions } from '../utils/view';
import { CloseUpHost } from './closeups/CloseUpHost';
import { BottomBar } from './frame/BottomBar';
import { GameFrame } from './frame/GameFrame';
import { PrimaryAction } from './frame/PrimaryAction';
import { TopBar } from './frame/TopBar';
import { MomentHost } from './moments/MomentHost';
import { MomentPoster } from './moments/MomentPoster';
import { RoleDialog } from './RoleDialog';
import { Stage } from './stage/Stage';

type Props = { room: RoomView; game: PlayerView };

/**
 * A seat's game screen: the board above, the table under the camera, your close-up rising over
 * it, and the caption, commit and log below. Big moments, the role and the tutorial sit on top.
 */
export function Game({ room, game }: Props) {
  const turnKey = `${game.phase}:${game.log.length}`;
  const [roleOpen, setRoleOpen] = useState(() => game.log.length <= 1);
  // Starts at the newest result, so a refresh never shows an old investigation again.
  const [seenInvestigation, setSeenInvestigation] = useState(() => lastInvestigationIndex(game));
  const turn = useTurnPick(game, turnKey);
  const moments = useMomentQueue(game);
  const hydrated = useIdentityHydrated();
  const tutorialSeen = useIdentity((s) => s.tutorialSeen);
  const markTutorialSeen = useIdentity((s) => s.markTutorialSeen);
  const showTutorial = hydrated && !tutorialSeen && game.phase !== 'gameOver';

  // A cast ballot keeps its vote tray, under the turn it opened in, until the fly-out ends.
  const closeUp = turn.cast ? 'vote' : closeUpFor({ game, seenInvestigation });
  // The dossier covers any later turn until it is closed, so that turn's commit waits too.
  const commit = closeUp !== 'investigation';
  const shot = shotFor({
    game,
    viewer: game.viewerId,
    selected: turn.selected,
    moment: moments.current,
  });

  return (
    <>
      <GameFrame closeUp={closeUp} phase={game.phase}>
        {({ tier, cover }) => ({
          top: (
            <TopBar
              tier={tier}
              game={game}
              code={room.code}
              surface="seat"
              isHost={room.youId === room.hostId}
              onRole={() => setRoleOpen(true)}
            />
          ),
          stage: (
            <Stage
              game={game}
              roster={room.seats}
              shot={shot}
              surface="seat"
              yourTurn={turnActions(game).length > 0}
              cover={cover}
              picking={turn.picking}
              className="absolute inset-0"
            />
          ),
          tray: (
            <>
              <CloseUpHost
                key={turn.cast?.key ?? turnKey}
                room={room}
                game={game}
                tier={tier}
                kind={closeUp}
                pick={turn.pick}
                onChoose={turn.choose}
                cast={turn.cast?.vote ?? null}
                onInvestigationClosed={() => setSeenInvestigation(lastInvestigationIndex(game))}
              />
              <MomentHost game={game} tier={tier} queue={moments} />
            </>
          ),
          bottom: (
            <BottomBar
              tier={tier}
              game={game}
              hostId={room.hostId}
              primary={
                commit ? (
                  <PrimaryAction
                    game={game}
                    hostId={room.hostId}
                    pick={turn.pick}
                    onAccepted={turn.clear}
                  />
                ) : null
              }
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

      <TutorialOverlay open={showTutorial} onDone={markTutorialSeen} />

      <RoleDialog
        game={game}
        youId={room.youId}
        open={roleOpen && !showTutorial}
        onClose={() => setRoleOpen(false)}
      />
    </>
  );
}
