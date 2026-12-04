import { CLIENT_EVENTS, emptySchema, gameActionSchema } from '@secret-hitler/core';
import { endGame, playAction, startGame } from '../../services/game.ts';
import type { Ctx } from '../../types/index.ts';
import { identityOf, onIntent } from '../intent.ts';
import type { GameSocket } from '../types.ts';

export function registerGameHandlers(ctx: Ctx, socket: GameSocket): void {
  onIntent(socket, CLIENT_EVENTS.gameStart, emptySchema, 1, () =>
    startGame(ctx, identityOf(socket)),
  );
  onIntent(socket, CLIENT_EVENTS.gameAction, gameActionSchema, 1, (payload) =>
    playAction(ctx, identityOf(socket), payload),
  );
  onIntent(socket, CLIENT_EVENTS.gameEnd, emptySchema, 1, () => endGame(ctx, identityOf(socket)));
}
