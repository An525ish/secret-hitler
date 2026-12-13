import { useId } from 'react';
import type { PlayerId } from '@secret-hitler/core';
import type { FilmFrame as Frame } from '../../utils/filmStrip';
import { WIN_REASON } from '../../utils/view';
import { TeamList } from './TeamList';

type Props = {
  frame: Extract<Frame, { kind: 'cast' }>;
  who: (id: PlayerId) => { name: string; avatar: number };
  className: string;
};

/** The last frame, only at game over (roles are public then): who won and both teams. */
export function CastFrame({ frame, who, className }: Props) {
  const id = useId();
  return (
    <li aria-labelledby={id} className={className}>
      <h3 id={id} className="font-display text-[1.25em] font-black tracking-[0.2em] uppercase">
        The cast
      </h3>
      <p>
        {frame.winner === 'liberal' ? 'Liberals' : 'Fascists'} won. {WIN_REASON[frame.reason]}
      </p>
      <TeamList
        players={frame.players}
        who={who}
        className="grid-cols-2 gap-x-3 border-t border-ink-950/15 pt-2"
      />
    </li>
  );
}
