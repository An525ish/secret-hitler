import type { GameState, PlayerId, RoomClosedReason, Rng } from '@secret-hitler/core';

export interface Seat {
  id: PlayerId;
  name: string;
  avatar: number;
  token: string;
  /** Socket id while connected, null while away. */
  connectionId: string | null;
}

export interface Room {
  code: string;
  hostId: PlayerId;
  /** Join order = table order once the game starts. */
  seats: Seat[];
  game: GameState | null;
  version: number;
  lastActivity: number;
  /** Pending disconnect grace timers, by seat. */
  graceTimers: Map<PlayerId, NodeJS.Timeout>;
}

/** Who sent an intent: resolved by the socket layer from the connection. */
export interface Identity {
  code: string;
  playerId: PlayerId;
}

export interface RoomStore {
  get(code: string): Room | undefined;
  set(room: Room): void;
  delete(code: string): void;
  all(): Iterable<Room>;
  readonly size: number;
}

/** How services tell the transport about changes. Implemented by the socket layer. */
export interface Notifier {
  roomChanged(room: Room): void;
  connectionClosed(connectionId: string, reason: RoomClosedReason): void;
  /** Adds a non-seated connection to the room's public table broadcast and sends it the board. */
  watch(connectionId: string, room: Room): void;
  /** The room is gone: tell its table watchers. Seats are already empty or idle by then. */
  roomClosed(code: string): void;
}

export interface Limits {
  maxRooms: number;
  /** How long a disconnected seat is held before removal (lobby) or host handover (game). */
  graceMs: number;
  /** A room with nobody connected is deleted after this long. */
  idleMs: number;
  /** Per-connection token bucket. Joins cost more than game actions. */
  rate: { capacity: number; refillPerSec: number };
}

export interface Ctx {
  store: RoomStore;
  notify: Notifier;
  rng: Rng;
  limits: Limits;
}
