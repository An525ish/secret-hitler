'use client';

import { useState } from 'react';
import { Eye, Flag } from 'lucide-react';
import { CLIENT_EVENTS, type PlayerId, type PlayerView, type RoomView } from '@secret-hitler/core';
import { Button, Dialog, HoldButton, PartyCard, PeekGuard } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { SoundToggle, useIdentity, useIdentityHydrated } from '@/features/identity';
import { TutorialOverlay } from '@/features/tutorial';
import { headline, nameOf, targetIds, turnActions } from '../utils/view';
import { ActionSheet } from './ActionSheet';
import { BigMoments } from './moments/BigMoments';
import { BoardSummary } from './board/BoardSummary';
import { PlayerGrid } from './board/PlayerGrid';
import { LogList } from './log/LogList';
import { RoleDialog } from './RoleDialog';

function lastInvestigationIndex(game: PlayerView, youId: PlayerId): number {
  return game.log.findLastIndex((e) => e.type === 'investigated' && e.presidentId === youId);
}

export function Game({ room, game }: { room: RoomView; game: PlayerView }) {
  const turnKey = `${game.phase}:${game.log.length}`;
  const [roleOpen, setRoleOpen] = useState(() => game.log.length <= 1);
  const [endOpen, setEndOpen] = useState(false);
  const [selection, setSelection] = useState<{ key: string; id: PlayerId } | null>(null);
  const investigationAt = lastInvestigationIndex(game, room.youId);
  const [seenInvestigation, setSeenInvestigation] = useState(investigationAt);
  const { send, pending } = useIntent();
  const hydrated = useIdentityHydrated();
  const tutorialSeen = useIdentity((s) => s.tutorialSeen);
  const markTutorialSeen = useIdentity((s) => s.markTutorialSeen);
  const showTutorial = hydrated && !tutorialSeen && game.phase !== 'gameOver';

  const targets = targetIds(turnActions(game));
  const selected =
    selection?.key === turnKey && targets.includes(selection.id) ? selection.id : null;
  const title = headline(game, room.youId);
  const isHost = room.youId === room.hostId;

  const investigation = investigationAt > seenInvestigation ? game.log[investigationAt] : undefined;
  const investigatedId = investigation?.type === 'investigated' ? investigation.targetId : null;
  const investigatedParty = game.players.find((p) => p.id === investigatedId)?.party ?? null;

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col">
      <header className="flex items-center gap-2 px-4 pt-safe pb-2">
        <p className="min-w-0 flex-1 font-display text-lg font-bold tracking-widest text-paper-muted">
          <span className="sr-only">Room </span>
          {room.code}
        </p>
        <SoundToggle />
        {isHost && game.phase !== 'gameOver' && (
          <Button
            variant="ghost"
            onClick={() => setEndOpen(true)}
            icon={<Flag aria-hidden className="size-5" />}
          >
            End
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={() => setRoleOpen(true)}
          icon={<Eye aria-hidden className="size-5" />}
        >
          Role
        </Button>
      </header>

      <main id="main" className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4">
        <BoardSummary board={game.board} />
        <PlayerGrid
          room={room}
          game={game}
          targets={targets}
          selected={selected}
          onSelect={(id) => setSelection({ key: turnKey, id })}
        />
        {game.phase !== 'gameOver' && (
          <LogList game={game} label="Game log" follow className="min-h-24 flex-1" />
        )}
      </main>

      <ActionSheet key={turnKey} room={room} game={game} title={title} selected={selected} />
      <p aria-live="polite" className="sr-only">
        {title}
      </p>

      <BigMoments game={game} />

      <TutorialOverlay open={showTutorial} onDone={markTutorialSeen} />

      <RoleDialog
        game={game}
        youId={room.youId}
        open={roleOpen && !showTutorial}
        onClose={() => setRoleOpen(false)}
      />

      <Dialog
        open={investigatedId !== null}
        onClose={() => setSeenInvestigation(investigationAt)}
        title={`${nameOf(game, investigatedId)}'s party`}
        description="Only you see this. Tell the table whatever you like."
      >
        <PeekGuard subject="their party" className="mx-auto aspect-5/7 w-40">
          {investigatedParty && <PartyCard party={investigatedParty} size="lg" />}
        </PeekGuard>
        <Button
          variant="secondary"
          className="mt-4 w-full"
          onClick={() => setSeenInvestigation(investigationAt)}
        >
          Close
        </Button>
      </Dialog>

      <Dialog
        open={endOpen}
        onClose={() => setEndOpen(false)}
        title="End the game?"
        description="Everyone goes back to the lobby. This game is lost."
      >
        <div className="flex flex-col gap-3">
          <HoldButton
            disabled={pending}
            onConfirm={() => send(CLIENT_EVENTS.gameEnd, {}, () => setEndOpen(false))}
          >
            End game
          </HoldButton>
          <Button variant="ghost" onClick={() => setEndOpen(false)}>
            Keep playing
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
