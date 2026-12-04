import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRng } from '@secret-hitler/core';
import type { Env } from './config/env.ts';
import { sweepIdleRooms } from './services/presence.ts';
import { createNotifier } from './socket/emit.ts';
import { createSocketServer, registerConnections } from './socket/index.ts';
import { createMemoryStore } from './store/roomStore.ts';
import type { Ctx, Limits } from './types/index.ts';

export const DEFAULT_LIMITS: Omit<Limits, 'maxRooms'> = {
  graceMs: 90_000,
  idleMs: 10 * 60_000,
  rate: { capacity: 20, refillPerSec: 5 },
};
const SWEEP_EVERY_MS = 60_000;

export interface GameServerHandle {
  ctx: Ctx;
  /** Resolves with the bound port (useful with PORT=0 in tests). */
  listen(): Promise<number>;
  close(): Promise<void>;
}

export function createServer(env: Env, limits: Partial<Limits> = {}): GameServerHandle {
  const http: HttpServer = createHttpServer((req, res) => {
    if (req.method === 'GET' && req.url === '/healthz') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, rooms: ctx.store.size }));
      return;
    }
    res.writeHead(404).end();
  });

  const io = createSocketServer(http, env.WEB_ORIGIN);
  const ctx: Ctx = {
    store: createMemoryStore(),
    notify: createNotifier(io),
    rng: createRng(),
    limits: { maxRooms: env.MAX_ROOMS, ...DEFAULT_LIMITS, ...limits },
  };
  registerConnections(io, ctx);

  const sweeper = setInterval(() => sweepIdleRooms(ctx), SWEEP_EVERY_MS);
  sweeper.unref();

  return {
    ctx,
    listen: () =>
      new Promise((resolve, reject) => {
        http.once('error', reject);
        http.listen(env.PORT, () => resolve((http.address() as AddressInfo).port));
      }),
    close: async () => {
      clearInterval(sweeper);
      for (const room of ctx.store.all()) {
        for (const timer of room.graceTimers.values()) clearTimeout(timer);
      }
      await io.close();
    },
  };
}
