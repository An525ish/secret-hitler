import type { Ack, ClientEvent } from '@secret-hitler/core';
import type { z } from 'zod';
import type { Identity } from '../types/index.ts';
import { ServiceError, errorCode } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';
import type { GameSocket } from './types.ts';

type Handler<S extends z.ZodType> = (payload: z.output<S>) => unknown;

/** Tokens an intent costs from the connection's bucket, and from its IP's bucket if set. */
export interface Price {
  socket: number;
  ip?: number;
}

export const PLAY: Price = { socket: 1 };
/** Joining / peeking is costlier than playing: room codes are worth brute-forcing. */
export const JOIN: Price = { socket: 5, ip: 5 };

/**
 * Registers one client intent: rate limit, parse, run, ack exactly once.
 * Intents without an ack callback are dropped: every client call must expect a reply.
 */
export function onIntent<S extends z.ZodType>(
  socket: GameSocket,
  event: ClientEvent,
  schema: S,
  price: Price,
  handler: Handler<S>,
): void {
  socket.on(event, (payload: unknown, ack: unknown) => {
    if (typeof ack !== 'function') return;
    const reply = ack as (result: Ack<unknown>) => void;

    const affordable =
      socket.data.bucket.take(price.socket) &&
      (price.ip === undefined || socket.data.ipBucket.take(price.ip));
    if (!affordable) return reply({ ok: false, code: 'rateLimited' });
    const parsed = schema.safeParse(payload);
    if (!parsed.success) return reply({ ok: false, code: 'invalidPayload' });

    try {
      reply({ ok: true, data: handler(parsed.data) });
    } catch (error) {
      const code = errorCode(error);
      if (!code) logger.error('intent failed', error, { event });
      reply({ ok: false, code: code ?? 'internal' });
    }
  });
}

export function identityOf(socket: GameSocket): Identity {
  const identity = socket.data.identity;
  if (!identity) throw new ServiceError('notInRoom');
  return identity;
}
