import type { PlayerId, Role } from '@secret-hitler/core';
import { Avatar, Badge } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { teamsOf } from '../../utils/teams';

type Player = { id: PlayerId; role: Role | null; alive: boolean };

type Props = {
  players: readonly Player[];
  who: (id: PlayerId) => { name: string; avatar: number };
  /** How the two sides sit: stacked in a replay frame, side by side on the win screen. */
  className?: string;
};

const SIDES = [
  { party: 'fascist', label: 'Fascists' },
  { party: 'liberal', label: 'Liberals' },
] as const;

/**
 * Both teams once roles are public: the Fascists with Hitler first, then the Liberals. Each
 * side is named by its glyph in its faction fill, so it reads on paper and on lacquer alike.
 * No headings, so it never competes with the frame's or the page's own.
 */
export function TeamList({ players, who, className }: Props) {
  const teams = teamsOf(players);
  return (
    <div className={cn('grid gap-3', className)}>
      {SIDES.map(({ party, label }) => {
        const { icon: Icon, surface } = ROLE_META[party];
        return (
          <div key={party} className="flex min-w-0 flex-col gap-2">
            <p className="flex items-center gap-2 font-display text-[0.85em] font-bold tracking-[0.18em] uppercase">
              <span
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-pill border text-paper',
                  surface,
                )}
              >
                <Icon aria-hidden className="size-3.5" />
              </span>
              {label}
            </p>
            <ul
              aria-label={label}
              className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-3 gap-y-2"
            >
              {teams[party].map(({ id, role, alive }) => {
                const { name, avatar } = who(id);
                return (
                  <li key={id} className="flex min-w-0 items-center gap-2">
                    <Avatar avatar={avatar} size="sm" dead={!alive} />
                    <span className="flex min-w-0 flex-col items-start gap-0.5">
                      <span className="max-w-full truncate font-semibold">{name}</span>
                      {role === 'hitler' && <Badge kind="hitler" />}
                      {!alive && <span className="sr-only">, executed</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
