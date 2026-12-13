import type { Role } from '@secret-hitler/core';

type Seated = { role: Role | null };

/** The two sides once roles are public: Hitler leads the Fascists, the rest keep seat order. */
export function teamsOf<T extends Seated>(players: readonly T[]): { fascist: T[]; liberal: T[] } {
  return {
    fascist: [
      ...players.filter((p) => p.role === 'hitler'),
      ...players.filter((p) => p.role === 'fascist'),
    ],
    liberal: players.filter((p) => p.role === 'liberal'),
  };
}
