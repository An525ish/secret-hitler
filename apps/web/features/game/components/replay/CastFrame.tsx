import { useId } from 'react';
import type { PlayerId } from '@secret-hitler/core';
import { Avatar, Badge } from '@/shared/components/ui';
import type { FilmFrame as Frame } from '../../utils/filmStrip';
import { WIN_REASON } from '../../utils/view';

type Props = {
  frame: Extract<Frame, { kind: 'cast' }>;
  who: (id: PlayerId) => { name: string; avatar: number };
  /** The TV: bigger medallions, read from across the room. */
  big: boolean;
  className: string;
};

/** The last frame, only at game over (roles are public then): who won and every role. */
export function CastFrame({ frame, who, big, className }: Props) {
  const id = useId();
  return (
    <li aria-labelledby={id} className={className}>
      <h3 id={id} className="font-display text-[1.25em] font-black tracking-[0.2em] uppercase">
        The cast
      </h3>
      <p>
        {frame.winner === 'liberal' ? 'Liberals' : 'Fascists'} won. {WIN_REASON[frame.reason]}
      </p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
        {frame.players.map(({ id: playerId, role, alive }) => {
          const { name, avatar } = who(playerId);
          return (
            <li key={playerId} className="flex min-w-0 items-center gap-2">
              <Avatar avatar={avatar} size={big ? 'lg' : 'md'} dead={!alive} />
              <span className="flex min-w-0 flex-col items-start gap-1">
                <span className="max-w-full truncate font-semibold">{name}</span>
                <span className="sr-only">, </span>
                <Badge kind={role} />
                {!alive && <span className="sr-only">, executed</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
