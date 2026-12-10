import type {
  Action,
  LogEntry,
  PlayerId,
  PlayerView,
  Power,
  Vote,
  WinReason,
} from '@secret-hitler/core';

/** Actions that move the game forward. Claims are optional extras, handled separately. */
export type TurnAction = Exclude<Action, { type: 'claim' }>;

export function turnActions(game: PlayerView): TurnAction[] {
  return game.actions.filter((a): a is TurnAction => a.type !== 'claim');
}

/** Changes when a turn starts. Claims never start one, so a claim landing keeps it. */
export function turnKey(game: PlayerView): string {
  return `${game.phase}:${game.log.filter((e) => e.type !== 'claim').length}`;
}

/** Players the viewer may tap right now (nominate or a targeted power), straight from the view. */
export function targetIds(actions: readonly TurnAction[]): PlayerId[] {
  return actions.flatMap((a) => {
    if (a.type === 'nominate') return [a.chancellorId];
    if (a.type === 'usePower' && a.targetId) return [a.targetId];
    return [];
  });
}

export function nameOf(game: PlayerView, id: PlayerId | null): string {
  return game.players.find((p) => p.id === id)?.name ?? 'Someone';
}

export function votesIn(game: PlayerView): { cast: number; total: number } {
  const alive = game.players.filter((p) => p.alive);
  return { cast: alive.filter((p) => p.hasVoted).length, total: alive.length };
}

/** Who must act next, the same for every seat and the table. Nobody during the vote. */
export function actorId(game: PlayerView): PlayerId | null {
  switch (game.phase) {
    case 'nominating':
    case 'legislativePresident':
    case 'vetoPending':
    case 'executive':
      return game.presidentId;
    case 'legislativeChancellor':
      return game.chancellorId;
    case 'voting':
    case 'gameOver':
      return null;
    default: {
      const unreachable: never = game.phase;
      return unreachable;
    }
  }
}

/** Players under a spotlight: the actor, or both candidates while the table votes. */
export function spotlightIds(game: PlayerView): PlayerId[] {
  const ids = game.phase === 'voting' ? [game.presidentId, game.chancellorId] : [actorId(game)];
  return ids.filter((id): id is PlayerId => id !== null);
}

type Election = Extract<LogEntry, { type: 'election' }>;

/** The most recent election, shown until the next vote opens. */
export function lastElection(game: PlayerView): Election | null {
  if (game.phase === 'voting') return null;
  for (let i = game.log.length - 1; i >= 0; i--) {
    const entry = game.log[i];
    if (entry?.type === 'election') return entry;
    if (entry?.type === 'gameStarted') return null;
  }
  return null;
}

export function lastVotes(game: PlayerView): Record<PlayerId, Vote> | null {
  return lastElection(game)?.votes ?? null;
}

const POWER_TITLE: Record<Power, string> = {
  investigate: 'Investigate a player',
  peek: 'Peek at the next three policies',
  specialElection: 'Pick the next President',
  execution: 'Execute a player',
};

const POWER_WAITING: Record<Power, string> = {
  investigate: 'is investigating a player',
  peek: 'is peeking at the policy deck',
  specialElection: 'is picking the next President',
  execution: 'is choosing who to execute',
};

export const WIN_REASON: Record<WinReason, string> = {
  liberalPolicies: 'Five Liberal policies enacted.',
  hitlerExecuted: 'Hitler was executed.',
  fascistPolicies: 'Six Fascist policies enacted.',
  hitlerElected: 'Hitler was elected Chancellor.',
};

/**
 * One line saying what's happening, from this viewer's seat (`null` = the table, which
 * always gets the bystander line). Used as sheet title and announcement.
 */
export function headline(game: PlayerView, youId: PlayerId | null): string {
  const president = nameOf(game, game.presidentId);
  const chancellor = nameOf(game, game.chancellorId);
  const isPresident = youId !== null && game.presidentId === youId;

  switch (game.phase) {
    case 'nominating':
      return isPresident ? 'Pick your Chancellor' : `Waiting on ${president} to pick a Chancellor`;
    case 'voting': {
      if (game.actions.some((a) => a.type === 'vote')) {
        return `Vote on ${president} and ${chancellor}`;
      }
      const { cast, total } = votesIn(game);
      return `Votes in: ${cast} of ${total}`;
    }
    case 'legislativePresident':
      return isPresident ? 'Discard one policy' : `${president} is discarding a policy`;
    case 'legislativeChancellor':
      return youId !== null && game.chancellorId === youId
        ? 'Enact one policy'
        : `${chancellor} is choosing a policy to enact`;
    case 'vetoPending':
      return isPresident ? `${chancellor} wants to veto` : `${president} is deciding on the veto`;
    case 'executive':
      if (!game.power) return `Waiting on ${president}`;
      return isPresident ? POWER_TITLE[game.power] : `${president} ${POWER_WAITING[game.power]}`;
    case 'gameOver':
      return game.winner === 'liberal' ? 'Liberals win' : 'Fascists win';
  }
}
