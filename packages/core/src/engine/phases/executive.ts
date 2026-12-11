import { findPlayer, partyOf } from '../rules.ts';
import type { GameState, PlayerId } from '../types.ts';
import { advancePresidency, endGame, turnIn } from './flow.ts';

export function usePower(state: GameState, targetId: PlayerId | null): void {
  const { presidentId, power } = turnIn(state, 'executive');
  const target = targetId === null ? undefined : findPlayer(state, targetId);

  switch (power) {
    case 'peek':
      state.log.push({ type: 'peeked', presidentId });
      return advancePresidency(state);
    case 'investigate':
      state.investigations.push({
        presidentId,
        targetId: target!.id,
        party: partyOf(target!.role),
      });
      state.log.push({ type: 'investigated', presidentId, targetId: target!.id });
      return advancePresidency(state);
    case 'specialElection':
      state.log.push({ type: 'specialElection', presidentId, targetId: target!.id });
      state.turn = { phase: 'nominating', presidentId: target!.id };
      return;
    case 'execution':
      target!.alive = false;
      state.log.push({ type: 'executed', presidentId, targetId: target!.id });
      if (target!.role === 'hitler') return endGame(state, 'liberal', 'hitlerExecuted');
      return advancePresidency(state);
    default:
      power satisfies never;
  }
}
