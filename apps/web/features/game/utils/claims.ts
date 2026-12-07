import {
  HAND_SIZE,
  type Action,
  type LogEntry,
  type Office,
  type PlayerView,
  type Policy,
} from '@secret-hitler/core';
import { nameOf } from './view.ts';

export type ClaimAction = Extract<Action, { type: 'claim' }>;

type ClaimEntry = Extract<LogEntry, { type: 'claim' }>;

/** A claim as the log shows it: who, in which office, and the hand they say they held. */
export type ClaimSlip = {
  name: string;
  office: Office;
  /** Liberals first. */
  hand: Policy[];
  /** The full line for screen readers: "Ben claims 2 Liberal and 1 Fascist as President". */
  sentence: string;
};

const OFFICE_LABEL: Record<Office, string> = {
  president: 'President',
  chancellor: 'Chancellor',
};

/** Cards the officer held: President 3, Chancellor 2. */
const CLAIM_HAND: Record<Office, number> = {
  president: HAND_SIZE,
  chancellor: HAND_SIZE - 1,
};

export function claimActions(game: PlayerView): ClaimAction[] {
  return game.actions.filter((a): a is ClaimAction => a.type === 'claim');
}

/** Cards the officer saw: President 3, Chancellor 2. Derived from the legal claim range. */
export function claimHandSize(actions: readonly ClaimAction[]): number {
  return Math.max(0, ...actions.map((a) => a.liberals));
}

/** The replay's short label for a claimed Liberal count out of a known hand size: "2F 1L". */
export function formatClaimLabel(liberals: number, handSize: number): string {
  const fascists = handSize - liberals;
  if (fascists === 0) return `${liberals} Liberal`;
  if (liberals === 0) return `${fascists} Fascist`;
  return `${fascists}F ${liberals}L`;
}

/** The claimed hand spelled out, Liberals first: "2 Liberal and 1 Fascist". */
function spokenHand(liberals: number, handSize: number): string {
  const fascists = handSize - liberals;
  if (fascists === 0) return `${liberals} Liberal`;
  if (liberals === 0) return `${fascists} Fascist`;
  return `${liberals} Liberal and ${fascists} Fascist`;
}

/** The hand as cards, Liberals first. */
function handOf(liberals: number, handSize: number): Policy[] {
  return [
    ...Array.from({ length: liberals }, (): Policy => 'liberal'),
    ...Array.from({ length: handSize - liberals }, (): Policy => 'fascist'),
  ];
}

/** One hand the officer can say they held, as its tile shows it. */
export type ClaimChoice = {
  liberals: number;
  /** Liberals first, as the faces fan out. */
  hand: Policy[];
  /** "2 Fascist, 1 Liberal" */
  label: string;
  /** The button's name, holding the long label: "Claim 2 Fascist, 1 Liberal". */
  name: string;
};

function choiceOf(liberals: number, size: number): ClaimChoice {
  const fascists = size - liberals;
  const label = [
    ...(fascists > 0 ? [`${fascists} Fascist`] : []),
    ...(liberals > 0 ? [`${liberals} Liberal`] : []),
  ].join(', ');
  return {
    liberals,
    hand: handOf(liberals, size),
    label,
    name: `Claim ${label}`,
  };
}

/** The officer's open claims as tiles, in the order the engine lists them (Fascist-heavy first). */
export function claimChoices(game: PlayerView): ClaimChoice[] {
  const actions = claimActions(game);
  const size = claimHandSize(actions);
  return actions.map(({ liberals }) => choiceOf(liberals, size));
}

/** Log index of the viewer's newest claim, -1 if they have made none. */
export function lastOwnClaim(game: PlayerView): number {
  return game.log.findLastIndex((e) => e.type === 'claim' && e.playerId === game.viewerId);
}

/**
 * The viewer's claim at log index `at`, with the tiles it was picked from, so the picker can
 * keep showing it stamped after the view has closed the claims.
 */
export function madeClaim(
  game: PlayerView,
  at: number,
): { choices: ClaimChoice[]; liberals: number } | null {
  const entry = game.log[at];
  if (entry?.type !== 'claim' || entry.playerId !== game.viewerId) return null;
  const size = CLAIM_HAND[entry.office];
  return {
    choices: Array.from({ length: size + 1 }, (_, liberals) => choiceOf(liberals, size)),
    liberals: entry.liberals,
  };
}

export function claimSlip(entry: ClaimEntry, game: PlayerView): ClaimSlip {
  const name = nameOf(game, entry.playerId);
  const size = CLAIM_HAND[entry.office];
  const { liberals } = entry;
  return {
    name,
    office: entry.office,
    hand: handOf(liberals, size),
    sentence: `${name} claims ${spokenHand(liberals, size)} as ${OFFICE_LABEL[entry.office]}`,
  };
}
