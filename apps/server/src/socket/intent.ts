import type { Ack, ClientEvent } from '@secret-hitler/core';
import type { z } from 'zod';
import type { Identity } from '../types/index.ts';
import { ServiceError, errorCode } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';
import type { GameSocket } from './types.ts';

type Handler<S extends z.ZodType> = (payload: z.output<S>) => unknown;

/**
 * Registers one client intent: rate limit, parse, run, ack exactly once.
 * Intents without an ack callback are dropped: every client call must expect a reply.
 */
export function onIntent<S extends z.ZodType>(
  socket: GameSocket,
  event: ClientEvent,
  schema: S,
  cost: number,
  handler: Handler<S>,
): void {
  socket.on(event, (payload: unknown, ack: unknown) => {
    if (typeof ack !== 'function') return;
    const reply = ack as (result: Ack<unknown>) => void;

    if (!socket.data.bucket.take(cost)) return reply({ ok: false, code: 'rateLimited' });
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
