import type { Phase, WinReason } from '../engine/index.ts';

/** Response shapes of the server's `/admin/*` routes, read by the web admin panel. */

export const ADMIN_RANGES = ['24h', '7d'] as const;
export type AdminRange = (typeof ADMIN_RANGES)[number];

/** Right now. `seated` counts seats, `connected` the seats with a live socket. */
export interface AdminLive {
  sockets: number;
  seated: number;
  connected: number;
  rooms: number;
  /** Rooms with a game in progress (not finished). */
  games: number;
}

export interface AdminTotals {
  roomsCreated: number;
  gamesStarted: number;
  gamesFinished: number;
}

export interface AdminOverview {
  now: number;
  startedAt: number;
  live: AdminLive;
  last24h: AdminTotals;
  heapMb: number;
  eventLoopP99Ms: number;
}

/** One chart bucket: the peak of each live count, and the total of each counter. */
export interface AdminPoint extends AdminTotals {
  t: number;
  sockets: number;
  seated: number;
  rooms: number;
  games: number;
}

export interface AdminHistory {
  range: AdminRange;
  bucketMs: number;
  from: number;
  to: number;
  /** Buckets with data only: a gap means the server was down. */
  points: AdminPoint[];
  outcomes: Record<WinReason, number>;
}

export interface AdminPlayer {
  name: string;
  avatar: number;
  connected: boolean;
  host: boolean;
}

export interface AdminRoom {
  code: string;
  phase: 'lobby' | Phase;
  /** Enacted policies, or null in the lobby. */
  policies: { liberal: number; fascist: number } | null;
  players: AdminPlayer[];
  createdAt: number;
  lastActivity: number;
}

export interface AdminRooms {
  rooms: AdminRoom[];
}
