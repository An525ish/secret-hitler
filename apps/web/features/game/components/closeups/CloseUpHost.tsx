'use client';

import { useEffect, type ReactNode } from 'react';
import type { PlayerView, RoomView, Vote } from '@secret-hitler/core';
import type { Tier } from '../../utils/camera';
import { lastInvestigationIndex, type CloseUpKind } from '../../utils/closeUp';
import { cue } from '../../utils/cue';
import type { TurnPick } from '../../utils/primary';
import { nameOf, turnActions } from '../../utils/view';
import { Claims } from '../Claims';
import { CloseUp } from './CloseUp';
import { GameOverCloseUp } from './GameOverCloseUp';
import { HandCloseUp } from './HandCloseUp';
import { InvestigationCloseUp } from './InvestigationCloseUp';
import { PeekCloseUp } from './PeekCloseUp';
import { VetoCloseUp } from './VetoCloseUp';
import { VoteCloseUp } from './VoteCloseUp';

type Props = {
  room: RoomView;
  game: PlayerView;
  tier: Tier;
  /** From `closeUpFor`. `null` still mounts the host, so the turn cue plays for stage picks. */
  kind: CloseUpKind | null;
  /** This turn's pick from `useTurnPick`, and its setter for ballots and cards. */
  pick: TurnPick;
  onChoose: (next: TurnPick) => void;
  /** The ballot flying out of a vote tray the view has already closed. */
  cast: Vote | null;
  onInvestigationClosed: () => void;
};

function trayFor(
  kind: CloseUpKind,
  { room, game, tier, pick, onChoose, cast, onInvestigationClosed }: Omit<Props, 'kind'>,
): { title: string; body: ReactNode } {
  // The turn's move comes first, so open claims never push it out of the tray: they follow it,
  // beside it once the screen is wide. With no turn left they are the whole tray.
  const turn = (title: string, body: ReactNode) => ({
    title,
    body: (
      <div className="flex flex-col gap-4 @[40rem]:flex-row @[40rem]:items-center">
        <div className="min-w-0 flex-1">{body}</div>
        <Claims game={game} beside />
      </div>
    ),
  });

  switch (kind) {
    case 'investigation': {
      const entry = game.log[lastInvestigationIndex(game)];
      const targetId = entry?.type === 'investigated' ? entry.targetId : null;
      const name = nameOf(game, targetId);
      const party = game.players.find((p) => p.id === targetId)?.party ?? null;
      return {
        title: `${name}'s party`,
        body: <InvestigationCloseUp name={name} party={party} onClose={onInvestigationClosed} />,
      };
    }
    case 'vote':
      return turn(
        'Your vote',
        <VoteCloseUp game={game} roster={room.seats} pick={pick} cast={cast} onChoose={onChoose} />,
      );
    case 'discard':
    case 'enact':
      return turn(
        'Your policies',
        <HandCloseUp
          game={game}
          hostId={room.hostId}
          kind={kind}
          pick={pick}
          onChoose={onChoose}
        />,
      );
    case 'veto':
      return turn('Veto?', <VetoCloseUp />);
    case 'peek':
      return turn('Top of the deck', <PeekCloseUp game={game} />);
    case 'claims':
      return { title: 'Your claim', body: <Claims game={game} /> };
    case 'gameOver':
      return { title: 'Replay', body: <GameOverCloseUp room={room} game={game} tier={tier} /> };
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

/**
 * The viewer's close-up. `Game` keys it by turn, so it mounts once per phase: one cue when
 * your turn starts, and every tray starts fresh.
 */
export function CloseUpHost({ kind, ...props }: Props) {
  // A host kept for a fly-out belongs to the turn before; the next turn's host cues.
  const yourTurn = props.cast === null && turnActions(props.game).length > 0;

  useEffect(() => {
    if (yourTurn) cue('turn');
  }, [yourTurn]);

  if (kind === null) return null;
  const { title, body } = trayFor(kind, props);
  return (
    <CloseUp key={kind} title={title}>
      {body}
    </CloseUp>
  );
}
