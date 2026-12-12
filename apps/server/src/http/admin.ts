import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ADMIN_RANGES,
  roomCodeSchema,
  type AdminOverview,
  type AdminRange,
} from '@secret-hitler/core';
import { closeRoomByAdmin, listRooms, liveCounts } from '../services/admin.ts';
import type { Metrics } from '../services/metrics.ts';
import { clientIp } from '../socket/client.ts';
import type { BucketPool } from '../socket/rateLimit.ts';
import type { Ctx } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';

/** A wrong token drains the bucket ten times faster than a good request. */
const FAILED_AUTH_COST = 10;
const CLOSE_PATH = /^\/admin\/rooms\/([^/]+)\/close$/;

export interface AdminDeps {
  ctx: Ctx;
  metrics: Metrics;
  token: string;
  origins: readonly string[];
  trustedProxies: number;
  buckets: BucketPool;
  startedAt: number;
  sockets(): number;
  system(): Pick<AdminOverview, 'heapMb' | 'eventLoopP99Ms'>;
}

const digest = (value: string) => createHash('sha256').update(value).digest();

/** `/admin/*`: origin check, preflight, rate limit, token, then one service call per route. */
export function createAdminHandler(deps: AdminDeps) {
  const expected = digest(`Bearer ${deps.token}`);
  const authorized = (header: string | undefined) =>
    header !== undefined && timingSafeEqual(digest(header), expected);

  return (req: IncomingMessage, res: ServerResponse): void => {
    const origin = req.headers.origin;
    if (origin !== undefined && !deps.origins.includes(origin)) return send(res, 403);
    if (origin !== undefined) {
      res.setHeader('access-control-allow-origin', origin);
      res.setHeader('vary', 'origin');
    }
    if (req.method === 'OPTIONS') {
      res.setHeader('access-control-allow-methods', 'GET, POST');
      res.setHeader('access-control-allow-headers', 'authorization');
      res.setHeader('access-control-max-age', '600');
      return send(res, 204);
    }

    const ip = clientIp(req, deps.trustedProxies);
    if (!deps.buckets.take(ip)) return send(res, 429);
    if (!authorized(req.headers.authorization)) {
      deps.buckets.take(ip, FAILED_AUTH_COST - 1);
      return send(res, 401);
    }

    const url = new URL(req.url ?? '/', 'http://admin');
    if (req.method === 'GET') {
      if (url.pathname === '/admin/overview') {
        const overview: AdminOverview = {
          now: Date.now(),
          startedAt: deps.startedAt,
          live: liveCounts(deps.ctx, deps.sockets()),
          last24h: deps.metrics.last24h(),
          ...deps.system(),
        };
        return send(res, 200, overview);
      }
      if (url.pathname === '/admin/rooms') return send(res, 200, { rooms: listRooms(deps.ctx) });
      if (url.pathname === '/admin/history') {
        const range = url.searchParams.get('range');
        if (!isRange(range)) return send(res, 400, { error: 'badRange' });
        return send(res, 200, deps.metrics.history(range));
      }
    }

    const close = req.method === 'POST' ? CLOSE_PATH.exec(url.pathname) : null;
    const code = close && roomCodeSchema.safeParse(close[1]);
    if (code?.success) {
      try {
        closeRoomByAdmin(deps.ctx, code.data);
        return send(res, 204);
      } catch (error) {
        if (error instanceof ServiceError && error.code === 'roomNotFound') return send(res, 404);
        throw error;
      }
    }
    send(res, 404);
  };
}

const isRange = (value: string | null): value is AdminRange =>
  ADMIN_RANGES.includes(value as AdminRange);

function send(res: ServerResponse, status: number, body?: unknown): void {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  if (body === undefined) return void res.writeHead(status).end();
  res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}
