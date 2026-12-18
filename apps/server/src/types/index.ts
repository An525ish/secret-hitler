import type { GameState, PlayerId, RoomClosedReason, Rng, WinReason } from '@secret-hitler/core';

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
  /** A Google Meet link the host added, shown in the lobby. */
  callUrl: string | null;
  /** Join order = table order once the game starts. */
  seats: Seat[];
  game: GameState | null;
  version: number;
  createdAt: number;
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
}

/** What services report for the admin panel's counters. Counts only: no codes, no names. */
export interface MetricsRecorder {
  roomCreated(): void;
  gameStarted(): void;
  gameFinished(reason: WinReason): void;
}

export interface Limits {
  maxRooms: number;
  /** How long a disconnected seat is held before removal (lobby) or host handover (game). */
  graceMs: number;
  /** A room with nobody connected is deleted after this long. */
  idleMs: number;
  /** Per-connection token bucket. Joins cost more than game actions. */
  rate: Rate;
  /** Per-IP token bucket, only for create / join / peek. Sized for many tables behind one NAT. */
  ipRate: Rate;
  /** Per-IP token bucket for the admin routes. A wrong token costs ten. */
  adminRate: Rate;
}

export interface Rate {
  capacity: number;
  refillPerSec: number;
}

export interface Ctx {
  store: RoomStore;
  notify: Notifier;
  metrics: MetricsRecorder;
  rng: Rng;
  limits: Limits;
}
