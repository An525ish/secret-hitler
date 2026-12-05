import type { Action, PlayerView } from '@secret-hitler/core';
import { claimActions } from './claims.ts';
import { turnActions } from './view.ts';

export type CloseUpKind =
  | 'investigation'
  | 'vote'
  | 'discard'
  | 'enact'
  | 'veto'
  | 'peek'
  | 'claims'
  | 'gameOver';

export type CloseUpInput = {
  game: PlayerView;
  /** Log index of the newest investigation result this viewer has closed, -1 for none. */
  seenInvestigation: number;
};

type TurnKind = Extract<CloseUpKind, 'vote' | 'discard' | 'enact' | 'veto' | 'peek'>;

/** Log index of the newest investigation this viewer made as President, -1 for the table. */
export function lastInvestigationIndex(game: PlayerView): number {
  const { viewerId } = game;
  if (viewerId === null) return -1;
  return game.log.findLastIndex((e) => e.type === 'investigated' && e.presidentId === viewerId);
}

/** The viewer's turn close-up. Nominate and targeted powers have none: they pick on the stage. */
function turnKind(game: PlayerView): TurnKind | null {
  const can = (type: Action['type']) => game.actions.some((a) => a.type === type);
  switch (game.phase) {
    case 'nominating':
    case 'gameOver':
      return null;
    case 'voting':
      return can('vote') ? 'vote' : null;
    case 'legislativePresident':
      return game.hand ? 'discard' : null;
    case 'legislativeChancellor':
      return game.hand ? 'enact' : null;
    case 'vetoPending':
      return can('respondVeto') ? 'veto' : null;
    case 'executive':
      return game.power === 'peek' && can('usePower') ? 'peek' : null;
    default: {
      const unreachable: never = game.phase;
      return unreachable;
    }
  }
}

/**
 * What rises from the bottom bar for this viewer: an unseen investigation result, then the turn,
 * then claims when they are the only move, then the replay. The table (`viewerId` null) never
 * gets one, so no close-up can mount there.
 */
export function closeUpFor({ game, seenInvestigation }: CloseUpInput): CloseUpKind | null {
  if (game.viewerId === null) return null;
  if (lastInvestigationIndex(game) > seenInvestigation) return 'investigation';
  const turn = turnKind(game);
  if (turn) return turn;
  if (turnActions(game).length === 0 && claimActions(game).length > 0) return 'claims';
  return game.phase === 'gameOver' ? 'gameOver' : null;
}
