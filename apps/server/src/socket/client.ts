import type { IncomingMessage } from 'node:http';

/**
 * Socket.IO's `cors` option only covers HTTP polling, so WebSocket upgrades are checked here.
 * No Origin header means not a browser: CORS can't protect against those anyway.
 */
export function originAllowed(origin: string | undefined, allowed: readonly string[]): boolean {
  return origin === undefined || allowed.includes(origin);
}

/**
 * Each trusted proxy appends the address it saw to `x-forwarded-for`, so with `trustedProxies`
 * in front the client is that many entries from the right. Anything further left is spoofable.
 */
export function clientIp(req: IncomingMessage, trustedProxies: number): string {
  const direct = req.socket.remoteAddress ?? 'unknown';
  if (trustedProxies === 0) return direct;
  const header = req.headers['x-forwarded-for'];
  const hops = (Array.isArray(header) ? header.join(',') : (header ?? ''))
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  return hops[hops.length - trustedProxies] ?? direct;
}
