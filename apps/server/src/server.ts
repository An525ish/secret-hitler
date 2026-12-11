import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createRng } from '@secret-hitler/core';
import type { Env } from './config/env.ts';
import { shutdownRooms, sweepIdleRooms } from './services/presence.ts';
import { createNotifier } from './socket/emit.ts';
import { createSocketServer, registerConnections } from './socket/index.ts';
import { createBucketPool } from './socket/rateLimit.ts';
import { createMemoryStore } from './store/roomStore.ts';
import type { Ctx, Limits } from './types/index.ts';
import { logger } from './utils/logger.ts';
import { safely } from './utils/safely.ts';

export const DEFAULT_LIMITS: Omit<Limits, 'maxRooms'> = {
  graceMs: 90_000,
  idleMs: 10 * 60_000,
  rate: { capacity: 20, refillPerSec: 5 },
  // 120 joins at once, then 2 a second: a classroom or a carrier NAT shares one IP,
  // while guessing room codes from one address stays slow.
  ipRate: { capacity: 600, refillPerSec: 10 },
};
const SWEEP_EVERY_MS = 60_000;
const STATS_EVERY_MS = 5 * 60_000;

/** One log line every few minutes: enough to see load and leaks without paid monitoring. */
export interface ServerStats {
  rooms: number;
  connections: number;
  ipBuckets: number;
  heapMb: number;
  eventLoopP99Ms: number;
}

export interface GameServerHandle {
  ctx: Ctx;
  /** Resolves with the bound port (useful with PORT=0 in tests). */
  listen(): Promise<number>;
  stats(): ServerStats;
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
  const ipBuckets = createBucketPool(ctx.limits.ipRate.capacity, ctx.limits.ipRate.refillPerSec);
  registerConnections(io, ctx, { ipBuckets, trustedProxies: env.TRUST_PROXY });

  const loopDelay = monitorEventLoopDelay();
  loopDelay.enable();
  const stats = (): ServerStats => ({
    rooms: ctx.store.size,
    connections: io.engine.clientsCount,
    ipBuckets: ipBuckets.size,
    heapMb: Math.round(process.memoryUsage().heapUsed / 1e6),
    eventLoopP99Ms: Math.round(loopDelay.percentile(99) / 1e6),
  });

  const sweeper = setInterval(
    safely('sweep', () => {
      sweepIdleRooms(ctx);
      ipBuckets.prune();
    }),
    SWEEP_EVERY_MS,
  );
  const reporter = setInterval(
    safely('stats', () => {
      logger.info('stats', { ...stats() });
      loopDelay.reset();
    }),
    STATS_EVERY_MS,
  );
  sweeper.unref();
  reporter.unref();

  return {
    ctx,
    listen: () =>
      new Promise((resolve, reject) => {
        http.once('error', reject);
        http.listen({ port: env.PORT, host: env.HOST }, () =>
          resolve((http.address() as AddressInfo).port),
        );
      }),
    stats,
    close: async () => {
      clearInterval(sweeper);
      clearInterval(reporter);
      loopDelay.disable();
      shutdownRooms(ctx);
      await io.close();
    },
  };
}
