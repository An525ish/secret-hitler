import { MIN_PLAYERS, apply, createGame, type GameActionPayload } from '@secret-hitler/core';
import type { Ctx, Identity } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';
import { commit, gameActive, requireHost, roomFor, seatFor } from './shared.ts';

/** Host starts a new game from the lobby or after a finished one. Seat order = table order. */
export function startGame(ctx: Ctx, identity: Identity): void {
  const room = roomFor(ctx, identity);
  requireHost(room, identity.playerId);
  if (gameActive(room)) throw new ServiceError('gameInProgress');
  if (room.seats.length < MIN_PLAYERS) throw new ServiceError('notEnoughPlayers');

  room.game = createGame(
    room.seats.map(({ id, name }) => ({ id, name })),
    ctx.rng,
  );
  ctx.metrics.gameStarted();
  logger.info('game started', { code: room.code, players: room.seats.length });
  commit(ctx, room);
}

/** The sender's seat is always the actor. Legality is entirely the engine's call. */
export function playAction(ctx: Ctx, identity: Identity, payload: GameActionPayload): void {
  const room = roomFor(ctx, identity);
  seatFor(room, identity.playerId);
  if (!room.game) throw new ServiceError('noGame');

  room.game = apply(room.game, { ...payload, actorId: identity.playerId }, ctx.rng);
  if (room.game.turn.phase === 'gameOver') {
    ctx.metrics.gameFinished(room.game.turn.reason);
    logger.info('game over', {
      code: room.code,
      winner: room.game.turn.winner,
      reason: room.game.turn.reason,
    });
  }
  commit(ctx, room);
}

/** Host abandons the current game (or clears a finished one) and everyone returns to the lobby. */
export function endGame(ctx: Ctx, identity: Identity): void {
  const room = roomFor(ctx, identity);
  requireHost(room, identity.playerId);
  if (!room.game) throw new ServiceError('noGame');
  room.game = null;
  commit(ctx, room);
}
