import type { Action, PlayerView } from '@secret-hitler/core';
import { SHORT_BOX, type Tier } from './camera.ts';
import { claimActions } from './claims.ts';
import { turnActions } from './view.ts';

export type CloseUpKind =
  'investigation' | 'vote' | 'discard' | 'enact' | 'veto' | 'peek' | 'claims' | 'gameOver';

export type CloseUpInput = {
  game: PlayerView;
  /** Log index of the newest investigation result this viewer has closed, -1 for none. */
  seenInvestigation: number;
};

type TurnKind = Extract<CloseUpKind, 'vote' | 'discard' | 'enact' | 'veto' | 'peek'>;

const TURN_KINDS: ReadonlySet<CloseUpKind> = new Set<TurnKind>([
  'vote',
  'discard',
  'enact',
  'veto',
  'peek',
]);

/** Log index of the newest investigation this viewer made as President, -1 if none. */
export function lastInvestigationIndex(game: PlayerView): number {
  const { viewerId } = game;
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
 * What rises from the caption for this viewer: an unseen investigation result, then the turn,
 * then open claims when they are the only move or the turn is picked on the stage above them (a
 * nomination or a targeted power), then the replay.
 */
export function closeUpFor({ game, seenInvestigation }: CloseUpInput): CloseUpKind | null {
  if (lastInvestigationIndex(game) > seenInvestigation) return 'investigation';
  const turn = turnKind(game);
  if (turn) return turn;
  const onStage = game.phase === 'nominating' || game.phase === 'executive';
  const free = onStage || turnActions(game).length === 0;
  if (free && claimActions(game).length > 0) return 'claims';
  return game.phase === 'gameOver' ? 'gameOver' : null;
}

/**
 * Whether open claims sit beside the move in this turn's tray. Only from the medium tier and on
 * a box at least `SHORT_BOX` tall (`boxHeight` in px, 0 when unmeasured): a phone's tray, upright
 * or on its side, holds one move, so its claims wait until the turn is done and rise on their own.
 */
export function claimsBeside(
  kind: CloseUpKind,
  game: PlayerView,
  tier: Tier,
  boxHeight = 0,
): boolean {
  const short = boxHeight > 0 && boxHeight < SHORT_BOX;
  return tier !== 'compact' && !short && TURN_KINDS.has(kind) && claimActions(game).length > 0;
}
