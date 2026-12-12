import type { AdminRoom, WinReason } from '@secret-hitler/core';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function ago(ms: number): string {
  if (ms < MIN) return 'just now';
  if (ms < HOUR) return `${Math.floor(ms / MIN)}m ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h ago`;
  return `${Math.floor(ms / DAY)}d ago`;
}

export function duration(ms: number): string {
  if (ms < MIN) return 'under a minute';
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const minutes = Math.floor((ms % HOUR) / MIN);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export const PHASE_LABEL: Record<AdminRoom['phase'], string> = {
  lobby: 'Lobby',
  nominating: 'Nominating',
  voting: 'Voting',
  legislativePresident: "President's hand",
  legislativeChancellor: "Chancellor's hand",
  vetoPending: 'Veto asked',
  executive: 'Executive power',
  gameOver: 'Game over',
};

export const OUTCOME_LABEL: Record<WinReason, string> = {
  liberalPolicies: 'Liberals: 5 policies',
  hitlerExecuted: 'Liberals: Hitler shot',
  fascistPolicies: 'Fascists: 6 policies',
  hitlerElected: 'Fascists: Hitler elected',
};
