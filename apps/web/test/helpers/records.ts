import assert from 'node:assert/strict';
import {
  legalActions,
  project,
  type Action,
  type GameState,
  type LogEntry,
  type Policy,
} from '@secret-hitler/core';
import { SEATS, newGame, nominateNext, play, presidentOf, voteAll } from './views.ts';

/** Round 1 elected, enacted and claimed by both officers, then round 2 voted down. */
export function story() {
  const start = newGame();
  const president = presidentOf(start);
  const { state: nominated, chancellorId: chancellor } = nominateNext(start);
  const elected = voteAll(nominated);
  const passed = play(elected, { type: 'discard', actorId: president, index: 0 });
  const enacted = play(passed, { type: 'discard', actorId: chancellor, index: 0 });
  const policy = enacted.log.findLast((e) => e.type === 'policyEnacted');
  assert.ok(policy?.type === 'policyEnacted');
  const byPresident = play(enacted, { type: 'claim', actorId: president, liberals: 1 });
  const claimed = play(byPresident, { type: 'claim', actorId: chancellor, liberals: 0 });
  const next = presidentOf(claimed);
  const nominee = legalActions(claimed, next).find(
    (a) => a.type === 'nominate' && a.chancellorId !== president,
  );
  assert.ok(nominee?.type === 'nominate');
  const second = play(claimed, nominee);
  const halfVoted = play(second, { type: 'vote', actorId: SEATS[0]!.id, vote: 'ja' });
  const failed = voteAll(second, 'nein');
  return {
    start,
    president,
    chancellor,
    policy: policy.policy,
    next,
    nominee: nominee.chancellorId,
    states: { elected, claimed, halfVoted, failed },
  };
}

/** Same seats and roles, but every card in the deck is Fascist, so each session enacts one. */
export function fascistDeck(n: number): GameState {
  const state = newGame(n);
  const drawPile = state.board.drawPile.map((): Policy => 'fascist');
  return { ...state, board: { ...state.board, drawPile } };
}

/** Never picks Hitler as Chancellor or target; every vote passes and every veto is proposed. */
function pick(actions: Action[], state: GameState): Action {
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  const preferred = actions.find((a) => {
    if (a.type === 'nominate') return a.chancellorId !== hitler;
    if (a.type === 'usePower') return a.targetId !== hitler;
    return a.type === 'vote' ? a.vote === 'ja' : a.type === 'proposeVeto';
  });
  return preferred ?? actions[0]!;
}

/** Plays every turn (claims skipped) until `done`. */
export function runUntil(start: GameState, done: (s: GameState) => boolean): GameState {
  let state = start;
  for (let step = 0; step < 500; step++) {
    if (done(state)) return state;
    const turn = state.players
      .map((p) => legalActions(state, p.id).filter((a) => a.type !== 'claim'))
      .find((actions) => actions.length > 0);
    if (!turn) throw new Error(`No one can act in ${state.turn.phase}`);
    state = play(state, pick(turn, state));
  }
  throw new Error(`Gave up in ${state.turn.phase}`);
}

/** 7 seats, all-Fascist deck: investigate, special election, two executions, vetoes, a win. */
export function sevenSeatGame() {
  const midGame = runUntil(fascistDeck(7), (s) => s.board.fascist === 3);
  const fullGame = runUntil(midGame, (s) => s.turn.phase === 'gameOver');
  return { midGame, fullGame };
}

/**
 * 6 seats, all-Fascist deck, at a nomination whose President is term-limited (they were the
 * last elected President too) beside a term-limited last Chancellor.
 */
export function limitedPresident(): GameState {
  return runUntil(fascistDeck(6), (s) => {
    if (!('presidentId' in s.turn) || s.turn.phase !== 'nominating') return false;
    return termLimitedIn(s).includes(s.turn.presidentId);
  });
}

/** Who the engine holds term-limited right now, as every view shows it. */
export function termLimitedIn(state: GameState): string[] {
  return project(state, state.players[0]!.id)
    .players.filter((p) => p.termLimited)
    .map((p) => p.id);
}

export function entries<T extends LogEntry['type']>(state: GameState, type: T) {
  return state.log.filter((e): e is Extract<LogEntry, { type: T }> => e.type === type);
}
