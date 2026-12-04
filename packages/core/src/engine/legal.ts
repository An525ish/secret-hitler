import { HAND_SIZE } from './constants.ts';
import { eligibleChancellors, findPlayer, isVetoUnlocked, livingPlayers } from './rules.ts';
import type { Action, GameState, PlayerId, Session } from './types.ts';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Every action `actorId` may take right now, fully enumerated. The single source of legality. */
export function legalActions(state: GameState, actorId: PlayerId): Action[] {
  const actor = findPlayer(state, actorId);
  if (!actor?.alive || state.turn.phase === 'gameOver') return [];
  return [...turnActions(state, actorId), ...claimActions(state, actorId)];
}

function turnActions(state: GameState, actorId: PlayerId): Action[] {
  const turn = state.turn;
  switch (turn.phase) {
    case 'nominating':
      if (actorId !== turn.presidentId) return [];
      return eligibleChancellors(state, actorId).map((chancellorId) => ({
        type: 'nominate',
        actorId,
        chancellorId,
      }));
    case 'voting':
      if (turn.votes[actorId]) return [];
      return [
        { type: 'vote', actorId, vote: 'ja' },
        { type: 'vote', actorId, vote: 'nein' },
      ];
    case 'legislativePresident':
      if (actorId !== turn.presidentId) return [];
      return range(turn.hand.length).map((index) => ({ type: 'discard', actorId, index }));
    case 'legislativeChancellor': {
      if (actorId !== turn.chancellorId) return [];
      const discards: Action[] = range(turn.hand.length).map((index) => ({
        type: 'discard',
        actorId,
        index,
      }));
      const canVeto = isVetoUnlocked(state) && !turn.vetoRejected;
      return canVeto ? [...discards, { type: 'proposeVeto', actorId }] : discards;
    }
    case 'vetoPending':
      if (actorId !== turn.presidentId) return [];
      return [
        { type: 'respondVeto', actorId, accept: true },
        { type: 'respondVeto', actorId, accept: false },
      ];
    case 'executive': {
      if (actorId !== turn.presidentId) return [];
      if (turn.power === 'peek') return [{ type: 'usePower', actorId, targetId: null }];
      const investigated = new Set(state.investigations.map((i) => i.targetId));
      return livingPlayers(state)
        .filter((p) => p.id !== actorId)
        .filter((p) => turn.power !== 'investigate' || !investigated.has(p.id))
        .map((p) => ({ type: 'usePower', actorId, targetId: p.id }));
    }
    case 'gameOver':
      return [];
  }
}

const LEGISLATING = new Set(['legislativePresident', 'legislativeChancellor', 'vetoPending']);

/** Officers of the most recent finished session may each claim once what they saw. */
function claimActions(state: GameState, actorId: PlayerId): Action[] {
  const session: Session | undefined = state.sessions.at(-1);
  if (!session || LEGISLATING.has(state.turn.phase)) return [];
  const office =
    session.presidentId === actorId
      ? 'president'
      : session.chancellorId === actorId
        ? 'chancellor'
        : null;
  if (!office || session.claims[office] !== undefined) return [];
  const handSize = office === 'president' ? HAND_SIZE : HAND_SIZE - 1;
  return range(handSize + 1).map((liberals) => ({ type: 'claim', actorId, liberals }));
}
