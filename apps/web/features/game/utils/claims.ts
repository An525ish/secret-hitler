import type { Action, PlayerView } from '@secret-hitler/core';

export type ClaimAction = Extract<Action, { type: 'claim' }>;

export function claimActions(game: PlayerView): ClaimAction[] {
  return game.actions.filter((a): a is ClaimAction => a.type === 'claim');
}

/** Cards the officer saw: President 3, Chancellor 2. Derived from the legal claim range. */
export function claimHandSize(actions: readonly ClaimAction[]): number {
  return Math.max(0, ...actions.map((a) => a.liberals));
}

/** Chip and log label for a claimed Liberal count out of a known hand size. */
export function formatClaimLabel(liberals: number, handSize: number): string {
  const fascists = handSize - liberals;
  if (fascists === 0) return `${liberals} Liberal`;
  if (liberals === 0) return `${fascists} Fascist`;
  return `${fascists}F ${liberals}L`;
}
