import { legalActions } from './legal.ts';
import { nominate, vote } from './phases/election.ts';
import { usePower } from './phases/executive.ts';
import { claim, discard, proposeVeto, respondVeto } from './phases/legislative.ts';
import type { Rng } from './rng.ts';
import { EngineError, type Action, type GameState } from './types.ts';

/** The only way to change a game. Never mutates `state`; throws EngineError on illegal actions. */
export function apply(state: GameState, action: Action, rng: Rng): GameState {
  assertLegal(state, action);
  const draft = structuredClone(state);

  switch (action.type) {
    case 'nominate':
      nominate(draft, action.chancellorId);
      break;
    case 'vote':
      vote(draft, action.actorId, action.vote, rng);
      break;
    case 'discard':
      discard(draft, action.index, rng);
      break;
    case 'proposeVeto':
      proposeVeto(draft);
      break;
    case 'respondVeto':
      respondVeto(draft, action.accept, rng);
      break;
    case 'usePower':
      usePower(draft, action.targetId);
      break;
    case 'claim':
      claim(draft, action.actorId, action.liberals);
      break;
    default:
      action satisfies never;
  }
  return draft;
}

function assertLegal(state: GameState, action: Action): void {
  if (state.turn.phase === 'gameOver') throw new EngineError('gameOver');
  const legal = legalActions(state, action.actorId);
  if (legal.some((a) => sameAction(a, action))) return;
  const rightTypeWrongArgs = legal.some((a) => a.type === action.type);
  throw new EngineError(rightTypeWrongArgs ? 'invalidTarget' : 'notYourTurn');
}

function sameAction(a: Action, b: Action): boolean {
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((k) => left[k] === right[k]);
}
