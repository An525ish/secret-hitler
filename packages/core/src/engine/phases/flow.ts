import { CHAOS_AT } from '../constants.ts';
import { shuffle, type Rng } from '../rng.ts';
import { needsReshuffle, nextLivingIndex, policyWinner, powerForSlot } from '../rules.ts';
import type { GameState, Government, Party, Phase, Policy, Turn, WinReason } from '../types.ts';

/** Narrow the draft's turn. Legality is checked before handlers run, so a mismatch is a bug. */
export function turnIn<P extends Phase>(state: GameState, phase: P): Extract<Turn, { phase: P }> {
  if (state.turn.phase !== phase)
    throw new Error(`Expected phase ${phase}, got ${state.turn.phase}`);
  return state.turn as Extract<Turn, { phase: P }>;
}

export function reshuffleIfNeeded(state: GameState, rng: Rng): void {
  if (!needsReshuffle(state)) return;
  const { board } = state;
  board.drawPile = shuffle([...board.drawPile, ...board.discardPile], rng);
  board.discardPile = [];
  state.log.push({ type: 'deckReshuffled' });
}

export function draw(state: GameState, count: number, rng: Rng): Policy[] {
  reshuffleIfNeeded(state, rng);
  return state.board.drawPile.splice(0, count);
}

export function endGame(state: GameState, winner: Party, reason: WinReason): void {
  state.turn = { phase: 'gameOver', winner, reason };
  state.log.push({ type: 'gameOver', winner, reason });
}

export function advancePresidency(state: GameState): void {
  state.rotationIndex = nextLivingIndex(state, state.rotationIndex);
  state.turn = { phase: 'nominating', presidentId: state.players[state.rotationIndex]!.id };
}

/** `government` is null for chaos: no power, term limits cleared. */
export function enactPolicy(
  state: GameState,
  policy: Policy,
  government: Government | null,
  rng: Rng,
): void {
  state.board[policy] += 1;
  state.board.electionTracker = 0;
  state.log.push({ type: 'policyEnacted', policy, chaos: government === null });
  if (!government) state.lastElected = null;

  const win = policyWinner(state);
  if (win) return endGame(state, win.winner, win.reason);

  reshuffleIfNeeded(state, rng);

  const power =
    government && policy === 'fascist'
      ? powerForSlot(state.players.length, state.board.fascist)
      : null;
  if (government && power) {
    state.turn = { phase: 'executive', ...government, power };
    return;
  }
  advancePresidency(state);
}

/** Failed election or accepted veto. Three in a row enacts the top policy. */
export function advanceTracker(state: GameState, rng: Rng): void {
  state.board.electionTracker += 1;
  if (state.board.electionTracker < CHAOS_AT) return advancePresidency(state);
  const [top] = draw(state, 1, rng);
  enactPolicy(state, top!, null, rng);
}
