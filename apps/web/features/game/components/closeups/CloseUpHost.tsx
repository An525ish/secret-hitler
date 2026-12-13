'use client';

import { useEffect, type ReactNode } from 'react';
import type { PlayerView, RoomView, Vote } from '@secret-hitler/core';
import { SHORT_BOX, type Tier } from '../../utils/camera';
import { claimsBeside, lastInvestigationIndex, type CloseUpKind } from '../../utils/closeUp';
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
  /** The camera box's px (0 until measured): a short box holds one move, like a phone. */
  boxHeight: number;
  /** From `closeUpFor`. `null` still mounts the host, so the turn cue plays for stage picks. */
  kind: CloseUpKind | null;
  /** From `useClaimHold`: the claim you just made, kept stamped a moment after it lands. */
  claimHold: number | null;
  /** This turn's pick from `useTurnPick`, and its setter for ballots and cards. */
  pick: TurnPick;
  onChoose: (next: TurnPick) => void;
  /** The ballot flying out of a vote tray the view has already closed. */
  cast: Vote | null;
  onInvestigationClosed: () => void;
  /** Whether the replay is lowered to its title row, and the toggle. */
  replay: { hidden: boolean; onToggle: () => void };
};

function trayFor(
  kind: CloseUpKind,
  props: Omit<Props, 'kind'>,
): {
  title: string;
  body: ReactNode;
  lower?: { hidden: boolean; onToggle: () => void; label: string };
} {
  const { room, game, tier, boxHeight, claimHold, pick, onChoose, cast, onInvestigationClosed } =
    props;
  // One move per tray on a phone, upright or on its side: open claims wait for a tray of their
  // own. From the medium tier, on a taller box, they sit beside the move.
  const beside = claimsBeside(kind, game, tier, boxHeight);
  const turn = (title: string, body: ReactNode) => ({
    title,
    body: beside ? (
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">{body}</div>
        <Claims game={game} held={claimHold} beside />
      </div>
    ) : (
      body
    ),
  });
  // A phone, upright or on its side: the turn banner names the government over the ballots. On
  // its side the hand drops its hint too, for the cards' height.
  const short = boxHeight > 0 && boxHeight < SHORT_BOX;
  const phone = tier === 'compact' || short;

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
        <VoteCloseUp game={game} pick={pick} cast={cast} onChoose={onChoose} named={!phone} />,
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
          hint={!beside && !short}
        />,
      );
    case 'veto':
      return turn('Veto?', <VetoCloseUp />);
    case 'peek':
      return turn('Top of the deck', <PeekCloseUp game={game} />);
    case 'claims':
      return { title: 'Your claim', body: <Claims game={game} held={claimHold} /> };
    case 'gameOver':
      return {
        title: 'Replay',
        body: <GameOverCloseUp room={room} game={game} tier={tier} short={short} />,
        lower: { ...props.replay, label: 'replay' },
      };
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
  const { title, body, lower } = trayFor(kind, props);
  return (
    <CloseUp key={kind} title={title} lower={lower}>
      {body}
    </CloseUp>
  );
}
