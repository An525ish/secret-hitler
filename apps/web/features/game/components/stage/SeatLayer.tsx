import type { ComponentProps, CSSProperties } from 'react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { seatGap, type Orientation, type Point } from '../../utils/seats';
import { Seat } from './Seat';
import { pointVars } from './TableObjects';

type Props = {
  game: PlayerView;
  /** Seat points per orientation, from `seatMap`: anchor first, then clockwise. */
  seats: Record<Orientation, ReadonlyMap<PlayerId, Point>>;
  /** Avatar and connection per player, from the room or table view. */
  roster: readonly LobbySeat[];
  /** The viewer's pick on the stage. Absent (the table, waiting players) means read-only seats. */
  picking?: {
    targets: readonly PlayerId[];
    selected: PlayerId | null;
    kind: 'pick' | 'execution';
    /** Called with the tapped seat, including the picked one (the caller clears it). */
    onPick: (id: PlayerId) => void;
  } | null;
};

function pickOf(id: PlayerId, picking: Props['picking']): ComponentProps<typeof Seat>['pick'] {
  if (!picking || picking.targets.length === 0) return 'off';
  if (!picking.targets.includes(id)) return 'dim';
  return picking.selected === id ? 'selected' : 'target';
}

/**
 * The label layer's seats, in clockwise DOM order from the viewer. Each `li` follows the camera
 * through `cam-label`, so the tile inside owns every other transition.
 */
export function SeatLayer({ game, seats, roster, picking = null }: Props) {
  const players = new Map(game.players.map((p) => [p.id, p]));
  const gaps = {
    '--gap-p': seatGap(seats.portrait.size, 'portrait'),
    '--gap-l': seatGap(seats.landscape.size, 'landscape'),
  } as CSSProperties;
  return (
    <ul aria-label="Players" style={gaps}>
      {[...seats.portrait].map(([id, portrait]) => {
        const player = players.get(id);
        const landscape = seats.landscape.get(id);
        if (!player || !landscape) return null;
        const seat = roster.find((s) => s.id === id);
        return (
          <li key={id} style={pointVars({ portrait, landscape })} className="cam-label seat-tile">
            <Seat
              player={player}
              game={game}
              avatar={seat?.avatar ?? 0}
              away={!seat?.connected}
              pick={pickOf(id, picking)}
              execution={picking?.kind === 'execution'}
              onPick={picking ? () => picking.onPick(id) : undefined}
            />
          </li>
        );
      })}
    </ul>
  );
}
