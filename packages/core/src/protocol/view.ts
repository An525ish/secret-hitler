import type {
  Action,
  LogEntry,
  Office,
  Party,
  Phase,
  PlayerId,
  Policy,
  Power,
  Role,
  WinReason,
} from '../engine/types.ts';

export interface PublicPlayer {
  id: PlayerId;
  name: string;
  alive: boolean;
  /** Role as known to this viewer, else null. */
  role: Role | null;
  /** Party as known to this viewer (from role or investigation), else null. */
  party: Party | null;
  termLimited: boolean;
  investigated: boolean;
  hasVoted: boolean;
}

export interface BoardView {
  liberal: number;
  fascist: number;
  electionTracker: number;
  drawCount: number;
  discardCount: number;
  /** Power per Fascist slot for this player count. */
  powers: (Power | null)[];
  vetoUnlocked: boolean;
}

/** A past session from the viewer's seat: only the cards they actually saw. */
export interface MySession {
  office: Office;
  presidentId: PlayerId;
  chancellorId: PlayerId;
  seen: Policy[];
  enacted: Policy | null;
}

export interface LobbySeat {
  id: PlayerId;
  name: string;
  avatar: number;
  connected: boolean;
}

/** Everything one connected player receives. Sent whole on every change. */
export interface RoomView {
  code: string;
  /** Increases on every change. Clients drop views older than the one they hold. */
  version: number;
  youId: PlayerId;
  hostId: PlayerId;
  /** The host's voice call link (a Google Meet URL), or null. Public to everyone in the room. */
  callUrl: string | null;
  seats: LobbySeat[];
  game: PlayerView | null;
}

export interface PlayerView {
  viewerId: PlayerId;
  phase: Phase;
  players: PublicPlayer[];
  presidentId: PlayerId | null;
  /** Nominee during voting, elected Chancellor afterwards. */
  chancellorId: PlayerId | null;
  board: BoardView;
  power: Power | null;
  hand: Policy[] | null;
  peek: Policy[] | null;
  actions: Action[];
  mySessions: MySession[];
  log: LogEntry[];
  winner: Party | null;
  winReason: WinReason | null;
}
