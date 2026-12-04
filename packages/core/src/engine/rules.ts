import {
  FASCIST_POLICIES_TO_WIN,
  HAND_SIZE,
  LIBERAL_POLICIES_TO_WIN,
  SMALL_TABLE,
  VETO_UNLOCK,
  powerTrack,
} from './constants.ts';
import type { GameState, Party, Player, PlayerId, Power, Role, WinReason } from './types.ts';

export function partyOf(role: Role): Party {
  return role === 'liberal' ? 'liberal' : 'fascist';
}

export function findPlayer(state: GameState, id: PlayerId): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function livingPlayers(state: GameState): Player[] {
  return state.players.filter((p) => p.alive);
}

/** Next living seat index strictly after `from`, wrapping around. */
export function nextLivingIndex(state: GameState, from: number): number {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (state.players[i]!.alive) return i;
  }
  throw new Error('No living players');
}

export function isTermLimited(state: GameState, id: PlayerId): boolean {
  const last = state.lastElected;
  if (!last) return false;
  if (last.chancellorId === id) return true;
  return livingPlayers(state).length > SMALL_TABLE && last.presidentId === id;
}

export function eligibleChancellors(state: GameState, presidentId: PlayerId): PlayerId[] {
  return livingPlayers(state)
    .filter((p) => p.id !== presidentId && !isTermLimited(state, p.id))
    .map((p) => p.id);
}

export function isVetoUnlocked(state: GameState): boolean {
  return state.board.fascist >= VETO_UNLOCK;
}

/** Power granted by the Fascist policy just enacted, if any. */
export function powerForSlot(playerCount: number, fascistCount: number): Power | null {
  return powerTrack(playerCount)[fascistCount - 1] ?? null;
}

export function policyWinner(state: GameState): { winner: Party; reason: WinReason } | null {
  if (state.board.liberal >= LIBERAL_POLICIES_TO_WIN) {
    return { winner: 'liberal', reason: 'liberalPolicies' };
  }
  if (state.board.fascist >= FASCIST_POLICIES_TO_WIN) {
    return { winner: 'fascist', reason: 'fascistPolicies' };
  }
  return null;
}

export function needsReshuffle(state: GameState): boolean {
  return state.board.drawPile.length < HAND_SIZE;
}
