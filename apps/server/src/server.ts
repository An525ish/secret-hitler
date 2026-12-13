import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createRng } from '@secret-hitler/core';
import type { Env } from './config/env.ts';
import { createAdminHandler } from './http/admin.ts';
import { liveCounts } from './services/admin.ts';
import { createMetrics, SAMPLE_EVERY_MS } from './services/metrics.ts';
import { shutdownRooms, sweepIdleRooms } from './services/presence.ts';
import { createNotifier } from './socket/emit.ts';
import { createSocketServer, registerConnections } from './socket/index.ts';
import { createBucketPool } from './socket/rateLimit.ts';
import { createMemoryStore } from './store/roomStore.ts';
import { loadStats, saveStats } from './store/statsFile.ts';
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
  // The panel polls a few routes every 10 s; six wrong tokens empty it for a minute.
  adminRate: { capacity: 60, refillPerSec: 1 },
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
  let admin: ReturnType<typeof createAdminHandler> | null = null;
  const http: HttpServer = createHttpServer((req, res) => {
    if (req.method === 'GET' && req.url === '/healthz') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, rooms: ctx.store.size }));
      return;
    }
    if (admin && req.url?.startsWith('/admin/')) {
      try {
        admin(req, res);
      } catch (error) {
        logger.error('admin request failed', error);
        if (!res.headersSent) res.writeHead(500).end();
      }
      return;
    }
    res.writeHead(404).end();
  });

  const startedAt = Date.now();
  const metrics = createMetrics((env.STATS_FILE && loadStats(env.STATS_FILE)) || undefined);
  const io = createSocketServer(http, env.WEB_ORIGIN);
  const ctx: Ctx = {
    store: createMemoryStore(),
    notify: createNotifier(io),
    metrics,
    rng: createRng(),
    limits: { maxRooms: env.MAX_ROOMS, ...DEFAULT_LIMITS, ...limits },
  };
  const ipBuckets = createBucketPool(ctx.limits.ipRate.capacity, ctx.limits.ipRate.refillPerSec);
  const adminBuckets = createBucketPool(
    ctx.limits.adminRate.capacity,
    ctx.limits.adminRate.refillPerSec,
  );
  registerConnections(io, ctx, { ipBuckets, trustedProxies: env.TRUST_PROXY });

  const loopDelay = monitorEventLoopDelay();
  loopDelay.enable();
  const system = () => ({
    heapMb: Math.round(process.memoryUsage().heapUsed / 1e6),
    eventLoopP99Ms: Math.round(loopDelay.percentile(99) / 1e6),
  });
  const stats = (): ServerStats => ({
    rooms: ctx.store.size,
    connections: io.engine.clientsCount,
    ipBuckets: ipBuckets.size,
    ...system(),
  });

  if (env.ADMIN_TOKEN) {
    admin = createAdminHandler({
      ctx,
      metrics,
      token: env.ADMIN_TOKEN,
      origins: env.WEB_ORIGIN,
      trustedProxies: env.TRUST_PROXY,
      buckets: adminBuckets,
      startedAt,
      sockets: () => io.engine.clientsCount,
      system,
    });
  }

  const takeSample = () => {
    const { heapMb, eventLoopP99Ms } = system();
    metrics.sample(liveCounts(ctx, io.engine.clientsCount), heapMb, eventLoopP99Ms);
  };
  const save = async () => {
    if (!env.STATS_FILE) return;
    try {
      await saveStats(env.STATS_FILE, metrics.snapshot());
    } catch (error) {
      logger.error('stats save failed', error);
    }
  };

  const sweeper = setInterval(
    safely('sweep', () => {
      sweepIdleRooms(ctx);
      ipBuckets.prune();
      adminBuckets.prune();
    }),
    SWEEP_EVERY_MS,
  );
  const sampler = setInterval(safely('sample', takeSample), SAMPLE_EVERY_MS);
  const reporter = setInterval(
    safely('stats', () => {
      logger.info('stats', { ...stats() });
      loopDelay.reset();
      void save();
    }),
    STATS_EVERY_MS,
  );
  sweeper.unref();
  sampler.unref();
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
      clearInterval(sampler);
      clearInterval(reporter);
      takeSample();
      await save();
      loopDelay.disable();
      shutdownRooms(ctx);
      await io.close();
    },
  };
}
