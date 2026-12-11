import { CLIENT_EVENTS, emptySchema, gameActionSchema } from '@secret-hitler/core';
import { endGame, playAction, startGame } from '../../services/game.ts';
import type { Ctx } from '../../types/index.ts';
import { PLAY, identityOf, onIntent } from '../intent.ts';
import type { GameSocket } from '../types.ts';

export function registerGameHandlers(ctx: Ctx, socket: GameSocket): void {
  onIntent(socket, CLIENT_EVENTS.gameStart, emptySchema, PLAY, () =>
    startGame(ctx, identityOf(socket)),
  );
  onIntent(socket, CLIENT_EVENTS.gameAction, gameActionSchema, PLAY, (payload) =>
    playAction(ctx, identityOf(socket), payload),
  );
  onIntent(socket, CLIENT_EVENTS.gameEnd, emptySchema, PLAY, () =>
    endGame(ctx, identityOf(socket)),
  );
}
