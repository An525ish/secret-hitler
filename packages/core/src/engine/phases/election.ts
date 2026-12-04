import { HAND_SIZE, HITLER_ZONE } from '../constants.ts';
import type { Rng } from '../rng.ts';
import { findPlayer, livingPlayers } from '../rules.ts';
import type { GameState, PlayerId, Vote } from '../types.ts';
import { advanceTracker, draw, endGame, turnIn } from './flow.ts';

export function nominate(state: GameState, chancellorId: PlayerId): void {
  const { presidentId } = turnIn(state, 'nominating');
  state.turn = { phase: 'voting', presidentId, chancellorId, votes: {} };
  state.log.push({ type: 'nominated', presidentId, chancellorId });
}

export function vote(state: GameState, actorId: PlayerId, ballot: Vote, rng: Rng): void {
  const turn = turnIn(state, 'voting');
  turn.votes[actorId] = ballot;

  const living = livingPlayers(state);
  if (Object.keys(turn.votes).length < living.length) return;

  const { presidentId, chancellorId, votes } = turn;
  const ja = Object.values(votes).filter((v) => v === 'ja').length;
  const passed = ja > living.length / 2;
  state.log.push({ type: 'election', presidentId, chancellorId, votes, passed });

  if (!passed) return advanceTracker(state, rng);

  state.lastElected = { presidentId, chancellorId };
  if (state.board.fascist >= HITLER_ZONE && findPlayer(state, chancellorId)?.role === 'hitler') {
    return endGame(state, 'fascist', 'hitlerElected');
  }

  const hand = draw(state, HAND_SIZE, rng);
  state.sessions.push({
    presidentId,
    chancellorId,
    presidentHand: [...hand],
    chancellorHand: [],
    enacted: null,
    claims: {},
  });
  state.turn = { phase: 'legislativePresident', presidentId, chancellorId, hand };
}
