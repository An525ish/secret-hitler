import { io, type Socket } from 'socket.io-client';
import {
  CLIENT_EVENTS,
  type ClientEvent,
  type ClientToServerEvents,
  type ErrorCode,
  type IntentPayload,
  type IntentResult,
  type ServerToClientEvents,
} from '@secret-hitler/core';
import { serverUrl } from '../utils/urls';
import { createGate } from './sessionGate';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
export type RequestErrorCode = ErrorCode | 'timeout';
export type RequestResult<E extends ClientEvent> = IntentResult<E> | { ok: false; code: 'timeout' };

const ACK_TIMEOUT_MS = 8000;
/** How long a move waits for the seat to come back after a drop before it gives up. */
const SEAT_WAIT_MS = 15_000;
/** Intents that don't need a seat: they are how you get one. */
const SEATLESS: ReadonlySet<ClientEvent> = new Set([
  CLIENT_EVENTS.roomCreate,
  CLIENT_EVENTS.roomJoin,
  CLIENT_EVENTS.roomPeek,
]);

let socket: GameSocket | undefined;
const seat = createGate();

/** One socket per tab, created on first use so static pages never open a connection. */
export function getSocket(): GameSocket {
  socket ??= io(serverUrl(process.env.NEXT_PUBLIC_SERVER_URL, location), { autoConnect: false });
  return socket;
}

/** Set by the room connection: true once a join is acked, false on any drop. */
export function setSeated(seated: boolean): void {
  seat.set(seated);
}

/**
 * Sends an intent only if the socket is up right now: no waiting for the seat, no ack. For
 * leaving, which must never land later in a room joined since.
 */
export function sendIfConnected<E extends ClientEvent>(event: E, payload: IntentPayload<E>): void {
  const s = socket;
  if (!s?.connected) return;
  const untyped = s as unknown as {
    emit: (event: E, payload: IntentPayload<E>, ack: () => void) => void;
  };
  untyped.emit(event, payload, () => {});
}

/** Sends an intent and waits for its ack. Never throws: a lost ack becomes `timeout`. */
export async function request<E extends ClientEvent>(
  event: E,
  payload: IntentPayload<E>,
): Promise<RequestResult<E>> {
  const s = getSocket();
  if (!s.connected) s.connect();
  if (!SEATLESS.has(event) && !(await seat.wait(SEAT_WAIT_MS))) {
    return { ok: false, code: 'timeout' };
  }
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
