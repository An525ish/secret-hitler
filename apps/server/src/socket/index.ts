import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { disconnect } from '../services/presence.ts';
import type { Ctx } from '../types/index.ts';
import { registerGameHandlers } from './handlers/game.ts';
import { registerRoomHandlers } from './handlers/room.ts';
import { createBucket } from './rateLimit.ts';
import type { GameServer } from './types.ts';

/** Largest legit payload is a join (~150 bytes). Anything near this is abuse. */
const MAX_PAYLOAD_BYTES = 4_096;

export function createSocketServer(httpServer: HttpServer, origins: string[]): GameServer {
  return new Server(httpServer, {
    cors: { origin: origins },
    maxHttpBufferSize: MAX_PAYLOAD_BYTES,
    serveClient: false,
  });
}

/** `ctx` is passed in because its notifier needs `io`, created first. */
export function registerConnections(io: GameServer, ctx: Ctx): void {
  io.on('connection', (socket) => {
    socket.data.bucket = createBucket(ctx.limits.rate.capacity, ctx.limits.rate.refillPerSec);
    registerRoomHandlers(ctx, socket);
    registerGameHandlers(ctx, socket);
    socket.on('disconnect', () => {
      if (socket.data.identity) disconnect(ctx, socket.data.identity, socket.id);
    });
  });
}
