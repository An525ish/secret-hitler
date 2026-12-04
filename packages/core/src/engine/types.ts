export type PlayerId = string;
export type Party = 'liberal' | 'fascist';
export type Role = Party | 'hitler';
export type Policy = Party;
export type Vote = 'ja' | 'nein';
export type Power = 'investigate' | 'peek' | 'specialElection' | 'execution';
export type Office = 'president' | 'chancellor';
export type WinReason = 'liberalPolicies' | 'hitlerExecuted' | 'fascistPolicies' | 'hitlerElected';

export interface Player {
  id: PlayerId;
  name: string;
  role: Role;
  alive: boolean;
}

export interface Government {
  presidentId: PlayerId;
  chancellorId: PlayerId;
}

export interface Board {
  liberal: number;
  fascist: number;
  electionTracker: number;
  drawPile: Policy[];
  discardPile: Policy[];
}

export interface Investigation {
  presidentId: PlayerId;
  targetId: PlayerId;
  party: Party;
}

/** Private record of one legislative session, shown only to its two officers. */
export interface Session extends Government {
  presidentHand: Policy[];
  chancellorHand: Policy[];
  enacted: Policy | null;
  claims: Partial<Record<Office, number>>;
}

export type Turn =
  | { phase: 'nominating'; presidentId: PlayerId }
  | {
      phase: 'voting';
      presidentId: PlayerId;
      chancellorId: PlayerId;
      votes: Record<PlayerId, Vote>;
    }
  | { phase: 'legislativePresident'; presidentId: PlayerId; chancellorId: PlayerId; hand: Policy[] }
  | {
      phase: 'legislativeChancellor';
      presidentId: PlayerId;
      chancellorId: PlayerId;
      hand: Policy[];
      vetoRejected: boolean;
    }
  | { phase: 'vetoPending'; presidentId: PlayerId; chancellorId: PlayerId; hand: Policy[] }
  | { phase: 'executive'; presidentId: PlayerId; chancellorId: PlayerId; power: Power }
  | { phase: 'gameOver'; winner: Party; reason: WinReason };

export type Phase = Turn['phase'];

export type LogEntry =
  | { type: 'gameStarted'; presidentId: PlayerId }
  | { type: 'nominated'; presidentId: PlayerId; chancellorId: PlayerId }
  | {
      type: 'election';
      presidentId: PlayerId;
      chancellorId: PlayerId;
      votes: Record<PlayerId, Vote>;
      passed: boolean;
    }
  | { type: 'policyEnacted'; policy: Policy; chaos: boolean }
  | { type: 'vetoProposed'; chancellorId: PlayerId }
  | { type: 'vetoResolved'; presidentId: PlayerId; accepted: boolean }
  | { type: 'deckReshuffled' }
  | { type: 'investigated'; presidentId: PlayerId; targetId: PlayerId }
  | { type: 'peeked'; presidentId: PlayerId }
  | { type: 'specialElection'; presidentId: PlayerId; targetId: PlayerId }
  | { type: 'executed'; presidentId: PlayerId; targetId: PlayerId }
  | { type: 'claim'; playerId: PlayerId; office: Office; liberals: number }
  | { type: 'gameOver'; winner: Party; reason: WinReason };

export interface GameState {
  /** Seat order. Presidency passes to the next living index. */
  players: Player[];
  board: Board;
  turn: Turn;
  /** Seat index the regular rotation continues from. Unchanged by a special election. */
  rotationIndex: number;
  /** Last elected government, for term limits. Cleared by chaos. */
  lastElected: Government | null;
  investigations: Investigation[];
  sessions: Session[];
  log: LogEntry[];
}

export type Action =
  | { type: 'nominate'; actorId: PlayerId; chancellorId: PlayerId }
  | { type: 'vote'; actorId: PlayerId; vote: Vote }
  | { type: 'discard'; actorId: PlayerId; index: number }
  | { type: 'proposeVeto'; actorId: PlayerId }
  | { type: 'respondVeto'; actorId: PlayerId; accept: boolean }
  | { type: 'usePower'; actorId: PlayerId; targetId: PlayerId | null }
  | { type: 'claim'; actorId: PlayerId; liberals: number };

export type ActionType = Action['type'];

export type EngineErrorCode = 'invalidPlayers' | 'gameOver' | 'notYourTurn' | 'invalidTarget';

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode) {
    super(code);
    this.name = 'EngineError';
    this.code = code;
  }
}
