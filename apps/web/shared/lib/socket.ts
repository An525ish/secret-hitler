import { io, type Socket } from 'socket.io-client';
import type {
  ClientEvent,
  ClientToServerEvents,
  ErrorCode,
  IntentPayload,
  IntentResult,
  ServerToClientEvents,
} from '@secret-hitler/core';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
export type RequestErrorCode = ErrorCode | 'timeout';
export type RequestResult<E extends ClientEvent> = IntentResult<E> | { ok: false; code: 'timeout' };

const ACK_TIMEOUT_MS = 8000;

let socket: GameSocket | undefined;

/** Same host as the page on port 4000 by default, so phones on the LAN reach a dev server. */
function serverUrl(): string {
  return process.env.NEXT_PUBLIC_SERVER_URL ?? `${location.protocol}//${location.hostname}:4000`;
}

/** One socket per tab, created on first use so static pages never open a connection. */
export function getSocket(): GameSocket {
  socket ??= io(serverUrl(), { autoConnect: false });
  return socket;
}

/** Sends an intent and waits for its ack. Never throws: a lost ack becomes `timeout`. */
export async function request<E extends ClientEvent>(
  event: E,
  payload: IntentPayload<E>,
): Promise<RequestResult<E>> {
  const s = getSocket();
  if (!s.connected) s.connect();
  // Socket.IO's emitWithAck can't resolve its overloads through a generic event name.
  const timed = s.timeout(ACK_TIMEOUT_MS) as unknown as {
    emitWithAck: (event: E, payload: IntentPayload<E>) => Promise<IntentResult<E>>;
  };
  try {
    return await timed.emitWithAck(event, payload);
  } catch {
    return { ok: false, code: 'timeout' };
  }
}
